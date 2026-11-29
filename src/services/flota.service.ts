import { Op, type Model, type ModelStatic } from 'sequelize';
import { Camion, Acoplado, Reparacion, Viaje } from '../models/cardinalidades.model.js';

const EN_REPARACION = 'En reparación';
const EN_VIAJE = 'En viaje';
const DISPONIBLE = 'Disponible';

const ESTADOS_VIAJE_EN_CURSO = ['en_curso', 'En curso'];
const ESTADOS_VIAJE_CANCELADO = ['cancelado', 'Cancelado'];

export class FlotaError extends Error {
    statusCode: number;
    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
    }
}

const hoyArgentina = (): string =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

export const validarFlotaDisponible = async (
    idCamion?: number | null,
    idAcoplado?: number | null
) => {
    if (idCamion) {
        const camion = await Camion.findByPk(idCamion);
        if (!camion) {
            throw new FlotaError(404, 'El camión especificado no existe');
        }
        const estadoCamion = String(camion.getDataValue('estado')).trim().toLowerCase();
        if (estadoCamion !== 'disponible') {
            throw new FlotaError(
                400,
                `El camión ${camion.getDataValue('patente')} no está disponible (estado actual: ${camion.getDataValue('estado')})`
            );
        }
    }

    if (idAcoplado) {
        const acoplado = await Acoplado.findByPk(idAcoplado);
        if (!acoplado) {
            throw new FlotaError(404, 'El acoplado especificado no existe');
        }
        const estadoAcoplado = String(acoplado.getDataValue('estado')).trim().toLowerCase();
        if (estadoAcoplado !== 'disponible') {
            throw new FlotaError(
                400,
                `El acoplado ${acoplado.getDataValue('patente')} no está disponible (estado actual: ${acoplado.getDataValue('estado')})`
            );
        }
    }
};

export const validarReglasViaje = async (params: {
    idChofer: number;
    idCamion: number;
    fechaCarga: string;
    idViajeExcluir?: number;
}) => {
    const { idChofer, idCamion, fechaCarga, idViajeExcluir } = params;

    // 1. Verificar que el chofer no esté en_curso ni tenga otro viaje el mismo día
    const viajeConflictoChofer = await Viaje.findOne({
        where: {
            id_chofer: idChofer,
            ...(idViajeExcluir ? { id_viaje: { [Op.ne]: idViajeExcluir } } : {}),
            [Op.or]: [
                { estado: { [Op.in]: ESTADOS_VIAJE_EN_CURSO } },
                {
                    fecha_carga: fechaCarga,
                    estado: { [Op.notIn]: ESTADOS_VIAJE_CANCELADO },
                },
            ],
        },
    });

    if (viajeConflictoChofer) {
        const estConflicto = String(viajeConflictoChofer.getDataValue('estado')).toLowerCase();
        const motivo =
            estConflicto === 'en_curso' || estConflicto === 'en curso'
                ? 'actualmente tiene un viaje en curso'
                : `ya tiene un viaje asignado para la fecha ${fechaCarga}`;

        throw new FlotaError(
            400,
            `El chofer seleccionado ${motivo} (Viaje #${viajeConflictoChofer.getDataValue('id_viaje')})`
        );
    }

    // 2. Verificar que el camión no tenga otro viaje asignado en la misma fecha_carga
    const viajeMismoDiaCamion = await Viaje.findOne({
        where: {
            id_camion: idCamion,
            fecha_carga: fechaCarga,
            estado: { [Op.notIn]: ESTADOS_VIAJE_CANCELADO },
            ...(idViajeExcluir ? { id_viaje: { [Op.ne]: idViajeExcluir } } : {}),
        },
    });

    if (viajeMismoDiaCamion) {
        throw new FlotaError(
            400,
            `El camión ya tiene asignado el Viaje #${viajeMismoDiaCamion.getDataValue('id_viaje')} para la fecha ${fechaCarga}`
        );
    }
};

const recalcular = async (
    modelo: ModelStatic<Model>,
    campoFk: 'id_camion' | 'id_acoplado',
    id: number
) => {
    const registro = await modelo.findByPk(id);
    if (!registro) {
        return;
    }

    const [reparacionesActivas, viajesEnCurso] = await Promise.all([
        Reparacion.count({
            where: {
                [campoFk]: id,
                estado: { [Op.ne]: 'Finalizada' },
                fecha_ingreso: { [Op.lte]: hoyArgentina() },
            },
        }),
        Viaje.count({
            where: {
                [campoFk]: id,
                estado: { [Op.in]: ESTADOS_VIAJE_EN_CURSO },
            },
        }),
    ]);

    const actual = registro.getDataValue('estado') as string;
    let nuevoEstado = DISPONIBLE;

    if (reparacionesActivas > 0) {
        nuevoEstado = EN_REPARACION;
    } else if (viajesEnCurso > 0) {
        nuevoEstado = EN_VIAJE;
    }

    if (actual !== nuevoEstado) {
        await registro.update({ estado: nuevoEstado });
    }
};

export const sincronizarEstadoFlota = async (
    idCamion?: number | null,
    idAcoplado?: number | null
) => {
    if (idCamion) {
        await recalcular(Camion, 'id_camion', idCamion);
    }
    if (idAcoplado) {
        await recalcular(Acoplado, 'id_acoplado', idAcoplado);
    }
};

export const sincronizarEstadoReparacion = sincronizarEstadoFlota;

export const sincronizarTodas = async () => {
    try {
        const [reparacionesPendientes, viajesEnCurso, camionesMarcados, acopladosMarcados] =
            await Promise.all([
                Reparacion.findAll({
                    where: { estado: { [Op.ne]: 'Finalizada' } },
                    attributes: ['id_camion', 'id_acoplado'],
                }),
                Viaje.findAll({
                    where: { estado: { [Op.in]: ESTADOS_VIAJE_EN_CURSO } },
                    attributes: ['id_camion', 'id_acoplado'],
                }),
                Camion.findAll({
                    where: { estado: { [Op.in]: [EN_REPARACION, EN_VIAJE] } },
                    attributes: ['id_camion'],
                }),
                Acoplado.findAll({
                    where: { estado: { [Op.in]: [EN_REPARACION, EN_VIAJE] } },
                    attributes: ['id_acoplado'],
                }),
            ]);

        const idsCamion = new Set<number>();
        const idsAcoplado = new Set<number>();

        for (const r of reparacionesPendientes) {
            const idC = r.getDataValue('id_camion') as number | null;
            const idA = r.getDataValue('id_acoplado') as number | null;
            if (idC) idsCamion.add(idC);
            if (idA) idsAcoplado.add(idA);
        }
        for (const v of viajesEnCurso) {
            const idC = v.getDataValue('id_camion') as number | null;
            const idA = v.getDataValue('id_acoplado') as number | null;
            if (idC) idsCamion.add(idC);
            if (idA) idsAcoplado.add(idA);
        }
        for (const c of camionesMarcados) {
            idsCamion.add(c.getDataValue('id_camion') as number);
        }
        for (const a of acopladosMarcados) {
            idsAcoplado.add(a.getDataValue('id_acoplado') as number);
        }

        for (const id of idsCamion) {
            await recalcular(Camion, 'id_camion', id);
        }
        for (const id of idsAcoplado) {
            await recalcular(Acoplado, 'id_acoplado', id);
        }
    } catch (error) {
        console.error('Error al sincronizar estados de flota:', error);
    }
};