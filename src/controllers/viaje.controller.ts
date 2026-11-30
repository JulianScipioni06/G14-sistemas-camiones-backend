import type { Request, Response } from 'express';
import { Op } from 'sequelize';
import { Viaje } from '../models/Viaje.js';
import { Ingreso } from '../models/Ingreso.js';
import type { ViajeRequest } from '../middlewares/viaje.middleware.js';
import {
    sincronizarEstadoFlota,
    validarFlotaDisponible,
    validarReglasViaje,
    FlotaError,
} from '../services/flota.service.js';

export const getViajes = async (req: Request, res: Response) => {
    try {
        let page = 1;
        if (req.query.page) {
            page = Number(req.query.page);
        }

        let limit = 10;
        if (req.query.limit) {
            limit = Number(req.query.limit);
        }

        let sortBy = 'id_viaje';
        if (req.query.sortBy) {
            sortBy = String(req.query.sortBy);
        }

        let order = 'DESC';
        if (req.query.order && String(req.query.order).toUpperCase() === 'ASC') {
            order = 'ASC';
        }

        const offset = (page - 1) * limit;
        const where: Record<string, unknown> = {};

        if (req.query.estado) {
            where.estado = String(req.query.estado);
        }

        if (req.query.id_camion) {
            where.id_camion = Number(req.query.id_camion);
        }

        if (req.query.id_chofer) {
            where.id_chofer = Number(req.query.id_chofer);
        }

        if (req.query.id_cliente) {
            where.id_cliente = Number(req.query.id_cliente);
        }

        if (req.query.search) {
            const search = String(req.query.search);
            where[Op.or as unknown as string] = [
                { destino: { [Op.iLike]: `%${search}%` } },
                { remito: { [Op.iLike]: `%${search}%` } },
                { estado: { [Op.iLike]: `%${search}%` } },
            ];
        }

        const { count, rows } = await Viaje.findAndCountAll({
            where,
            limit,
            offset,
            order: [[sortBy, order]],
        });

        res.status(200).json({
            msg: 'Ok',
            code: 200,
            total: count,
            page,
            limit,
            data: rows,
        });
    } catch (error) {
        res.status(500).json({
            msg: 'Error al obtener los viajes',
            code: 500,
            error,
        });
    }
};

export const getViajeById = (req: ViajeRequest, res: Response) => {
    res.status(200).json({
        msg: 'Ok',
        code: 200,
        data: req.viaje,
    });
};

export const createViaje = async (req: Request, res: Response) => {
    try {
        const {
            fecha_carga,
            remito,
            kgs,
            kms_recorridos,
            destino,
            estado,
            id_camion,
            id_acoplado,
            id_chofer,
            id_cliente,
        } = req.body;

        let estadoViaje = 'pendiente';
        if (estado) {
            estadoViaje = String(estado);
        }

        const estadosCerrados = ['finalizado', 'cancelado'];
        if (!estadosCerrados.includes(estadoViaje.trim().toLowerCase())) {
            await validarFlotaDisponible(
                Number(id_camion),
                id_acoplado ? Number(id_acoplado) : null
            );

            await validarReglasViaje({
                idChofer: Number(id_chofer),
                idCamion: Number(id_camion),
                fechaCarga: String(fecha_carga),
            });
        }

        const remitoIngresado = remito ? String(remito).trim() : '';

        const nuevoViaje = await Viaje.create({
            fecha_carga,
            remito: remitoIngresado || null,
            kgs,
            kms_recorridos,
            destino,
            estado: estadoViaje,
            id_camion,
            id_acoplado,
            id_chofer,
            id_cliente,
        });

        // Si el remito se dejó vacío, generarlo automáticamente usando el ID del viaje
        if (!remitoIngresado) {
            const idGenerado = Number(nuevoViaje.getDataValue('id_viaje'));
            const remitoAutomatico = `R-0001-${String(idGenerado).padStart(8, '0')}`;
            await nuevoViaje.update({ remito: remitoAutomatico });
        }

        await sincronizarEstadoFlota(
            Number(id_camion),
            id_acoplado ? Number(id_acoplado) : null
        );

        res.status(201).json({
            msg: 'Viaje creado correctamente',
            code: 201,
            data: nuevoViaje,
        });
    } catch (error) {
        if (error instanceof FlotaError) {
            res.status(error.statusCode).json({
                msg: error.message,
                code: error.statusCode,
            });
            return;
        }

        const err = error as { name?: string };
        if (err.name === 'SequelizeForeignKeyConstraintError') {
            res.status(400).json({
                msg: 'El camión, acoplado, chofer o cliente especificado no existe',
                code: 400,
            });
            return;
        }

        res.status(500).json({
            msg: 'Error al crear el viaje',
            code: 500,
            error,
        });
    }
};

export const updateViaje = async (req: ViajeRequest, res: Response) => {
    try {
        const viajeExistente = req.viaje!;
        const idViajeActual = Number(viajeExistente.getDataValue('id_viaje'));
        const estadoAnterior = String(viajeExistente.getDataValue('estado')).trim().toLowerCase();
        const camionAnterior = Number(viajeExistente.getDataValue('id_camion'));
        const choferAnterior = Number(viajeExistente.getDataValue('id_chofer'));
        const fechaAnterior = String(viajeExistente.getDataValue('fecha_carga'));
        const acopladoAnteriorVal = viajeExistente.getDataValue('id_acoplado');
        const acopladoAnterior = acopladoAnteriorVal ? Number(acopladoAnteriorVal) : null;

        const estadosCerrados = ['finalizado', 'cancelado'];

        if (estadosCerrados.includes(estadoAnterior)) {
            throw new FlotaError(
                400,
                `No se puede modificar un viaje que ya está ${viajeExistente.getDataValue('estado')}`
            );
        }

        const {
            fecha_carga,
            remito,
            kgs,
            kms_recorridos,
            destino,
            estado,
            id_camion,
            id_acoplado,
            id_chofer,
            id_cliente,
        } = req.body;

        const estadoFinal =
            estado !== undefined ? String(estado).trim().toLowerCase() : estadoAnterior;
        const quedaActivo = !estadosCerrados.includes(estadoFinal);

        const nuevoCamionId =
            id_camion !== undefined && id_camion !== ''
                ? Number(id_camion)
                : camionAnterior;

        const nuevoAcopladoId =
            id_acoplado !== undefined
                ? id_acoplado !== null && id_acoplado !== ''
                    ? Number(id_acoplado)
                    : null
                : acopladoAnterior;

        const nuevoChoferId =
            id_chofer !== undefined && id_chofer !== ''
                ? Number(id_chofer)
                : choferAnterior;

        const nuevaFechaCarga =
            fecha_carga !== undefined && fecha_carga !== ''
                ? String(fecha_carga)
                : fechaAnterior;

        if (quedaActivo) {
            const validarCamion = nuevoCamionId !== camionAnterior ? nuevoCamionId : null;
            const validarAcoplado =
                nuevoAcopladoId !== acopladoAnterior ? nuevoAcopladoId : null;

            await validarFlotaDisponible(validarCamion, validarAcoplado);

            await validarReglasViaje({
                idChofer: nuevoChoferId,
                idCamion: nuevoCamionId,
                fechaCarga: nuevaFechaCarga,
                idViajeExcluir: idViajeActual,
            });
        }

        const remitoFinal =
            remito !== undefined
                ? String(remito).trim() || `R-0001-${String(idViajeActual).padStart(8, '0')}`
                : viajeExistente.getDataValue('remito');

        await viajeExistente.update({
            fecha_carga: nuevaFechaCarga,
            remito: remitoFinal,
            kgs,
            kms_recorridos,
            destino,
            estado,
            id_camion: nuevoCamionId,
            id_acoplado: nuevoAcopladoId,
            id_chofer: nuevoChoferId,
            id_cliente,
        });

        await sincronizarEstadoFlota(nuevoCamionId, nuevoAcopladoId);

        if (camionAnterior !== nuevoCamionId || acopladoAnterior !== nuevoAcopladoId) {
            await sincronizarEstadoFlota(
                camionAnterior !== nuevoCamionId ? camionAnterior : null,
                acopladoAnterior !== nuevoAcopladoId ? acopladoAnterior : null
            );
        }

        if (estadoFinal === 'finalizado') {
            await Ingreso.update(
                { estado: 'Cobrado' },
                { where: { id_viaje: idViajeActual } }
            );
        }

        res.status(200).json({
            msg: 'Viaje actualizado correctamente',
            code: 200,
            data: viajeExistente,
        });
    } catch (error) {
        if (error instanceof FlotaError) {
            res.status(error.statusCode).json({
                msg: error.message,
                code: error.statusCode,
            });
            return;
        }

        const err = error as { name?: string };
        if (err.name === 'SequelizeForeignKeyConstraintError') {
            res.status(400).json({
                msg: 'El camión, acoplado, chofer o cliente especificado no existe',
                code: 400,
            });
            return;
        }

        res.status(500).json({
            msg: 'Error al actualizar el viaje',
            code: 500,
            error,
        });
    }
};

export const deleteViaje = async (req: ViajeRequest, res: Response) => {
    try {
        const idCamion = Number(req.viaje!.getDataValue('id_camion'));
        const idAcopladoVal = req.viaje!.getDataValue('id_acoplado');
        const idAcoplado = idAcopladoVal ? Number(idAcopladoVal) : null;

        await req.viaje!.destroy();

        await sincronizarEstadoFlota(idCamion, idAcoplado);

        res.status(200).json({
            msg: 'Viaje eliminado correctamente',
            code: 200,
        });
    } catch (error) {
        res.status(500).json({
            msg: 'Error al eliminar el viaje',
            code: 500,
            error,
        });
    }
};