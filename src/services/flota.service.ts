import { Op, type Model, type ModelStatic } from 'sequelize';
import { Camion, Acoplado, Reparacion } from '../models/cardinalidades.model.js';

const EN_REPARACION = 'En reparación';
const DISPONIBLE = 'Disponible';


const hoyArgentina = (): string =>
    new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

const recalcular = async (
    modelo: ModelStatic<Model>,
    campoFk: 'id_camion' | 'id_acoplado',
    id: number
) => {
    const registro = await modelo.findByPk(id);
    if (!registro) {
        return;
    }

    const activas = await Reparacion.count({
        where: {
            [campoFk]: id,
            estado: { [Op.ne]: 'Finalizada' },
            fecha_ingreso: { [Op.lte]: hoyArgentina() },
        },
    });

    const actual = registro.getDataValue('estado') as string;

    if (activas > 0 && actual !== EN_REPARACION) {
        await registro.update({ estado: EN_REPARACION });
    } else if (activas === 0 && actual === EN_REPARACION) {
        await registro.update({ estado: DISPONIBLE });
    }
};

export const sincronizarEstadoReparacion = async (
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

// Se ejecuta al iniciar el servidor y cada hora, para que una reparación programada pase a activa el día que corresponde.
export const sincronizarTodas = async () => {
    try {
        const pendientes = await Reparacion.findAll({
            where: { estado: { [Op.ne]: 'Finalizada' } },
            attributes: ['id_camion', 'id_acoplado'],
        });

        const [camionesMarcados, acopladosMarcados] = await Promise.all([
            Camion.findAll({ where: { estado: EN_REPARACION }, attributes: ['id_camion'] }),
            Acoplado.findAll({ where: { estado: EN_REPARACION }, attributes: ['id_acoplado'] }),
        ]);

        const idsCamion = new Set<number>();
        const idsAcoplado = new Set<number>();

        for (const r of pendientes) {
            const idC = r.getDataValue('id_camion') as number | null;
            const idA = r.getDataValue('id_acoplado') as number | null;
            if (idC) {
                idsCamion.add(idC);
            }
            if (idA) {
                idsAcoplado.add(idA);
            }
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