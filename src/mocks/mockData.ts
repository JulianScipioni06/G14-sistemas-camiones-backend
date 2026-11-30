export interface MockStore {
  usuarios: Record<string, unknown>[];
  choferes: Record<string, unknown>[];
  camiones: Record<string, unknown>[];
  acoplados: Record<string, unknown>[];
  clientes: Record<string, unknown>[];
  viajes: Record<string, unknown>[];
  reparaciones: Record<string, unknown>[];
  ingresos: Record<string, unknown>[];
  gastos: Record<string, unknown>[];
  incidencias: Record<string, unknown>[];
}

export const mockStore: MockStore = {
    usuarios: [
        {
            id_usuario: 1,
            usuario: 'admin_test',
            contrasena_plana: '1234',
            rol: 'admin',
        },
        {
            id_usuario: 2,
            usuario: 'operador_test',
            contrasena_plana: '1234',
            rol: 'operador',
        },
        {
            id_usuario: 3,
            usuario: 'chofer_test',
            contrasena_plana: '1234',
            rol: 'chofer',
        },
        {
            id_usuario: 4,
            usuario: 'mfernandez',
            contrasena_plana: '1234',
            rol: 'chofer',
        },
    ],

    choferes: [
        {
            id_chofer: 1,
            dni: '34567890',
            nombre_completo: 'Carlos Alberto Gómez',
            telefono: '291-4521890',
            domicilio: 'Av. Alem 1240, Bahía Blanca',
            email: 'cgomez@logistica.com',
            vencimiento_carnet: '2027-08-15',
            id_usuario: 3,
        },
        {
            id_chofer: 2,
            dni: '36123456',
            nombre_completo: 'Martín Fernández',
            telefono: '291-5098741',
            domicilio: 'Zelarrayán 845, Bahía Blanca',
            email: 'mfernandez@logistica.com',
            vencimiento_carnet: '2027-11-20',
            id_usuario: 4,
        },
    ],

    camiones: [
        {
            id_camion: 1,
            patente: 'AE 452 KL',
            marca: 'Scania',
            modelo: 'R450 Highline',
            capacidad: 28000,
            tara: 8200,
            estado: 'disponible',
            kms_recorridos: 142500,
            vencimiento_vtv: '2027-05-10',
            vencimiento_seguro: '2027-04-01',
        },
        {
            id_camion: 2,
            patente: 'AF 819 MP',
            marca: 'Volvo',
            modelo: 'FH 460',
            capacidad: 30000,
            tara: 8500,
            estado: 'en_viaje',
            kms_recorridos: 98300,
            vencimiento_vtv: '2027-06-18',
            vencimiento_seguro: '2027-03-25',
        },
        {
            id_camion: 3,
            patente: 'AD 204 TR',
            marca: 'Mercedes-Benz',
            modelo: 'Actros 2651',
            capacidad: 29000,
            tara: 8400,
            estado: 'en_taller',
            kms_recorridos: 215400,
            vencimiento_vtv: '2027-02-28',
            vencimiento_seguro: '2027-07-12',
        },
    ],

    acoplados: [
        {
            id_acoplado: 1,
            patente: 'AE 910 QW',
            tipo: 'Tolva Cerealera',
            capacidad: 26000,
            tara: 5800,
            estado: 'disponible',
            vencimiento_vtv: '2027-05-10',
            vencimiento_seguro: '2027-04-01',
        },
        {
            id_acoplado: 2,
            patente: 'AF 331 ZX',
            tipo: 'Semirremolque Baranda Volcable',
            capacidad: 28000,
            tara: 6200,
            estado: 'en_viaje',
            vencimiento_vtv: '2027-06-18',
            vencimiento_seguro: '2027-03-25',
        },
    ],

    clientes: [
        {
            id_cliente: 1,
            razon_social: 'Agroexportadora del Sur S.A.',
            cuit: '30-71458963-2',
            direccion: 'Ruta 3 Sur Km 695, Bahía Blanca',
            telefono: '291-4881200',
            email: 'logistica@agroexportadorasur.com.ar',
        },
        {
            id_cliente: 2,
            razon_social: 'Molinos Pampeanos S.R.L.',
            cuit: '30-68945120-8',
            direccion: 'Parque Industrial, Trenque Lauquen',
            telefono: '2392-425600',
            email: 'despachos@molinospampeanos.com.ar',
        },
        {
            id_cliente: 3,
            razon_social: 'Terminal Portuaria White S.A.',
            cuit: '30-70998123-5',
            direccion: 'Av. San Martín 2100, Ingeniero White',
            telefono: '291-4570900',
            email: 'operaciones@terminalwhite.com.ar',
        },
    ],

    viajes: [
        {
            id_viaje: 1,
            fecha_carga: '2026-11-26',
            remito: '0001-00004521',
            kgs: 28500,
            kms_recorridos: 420,
            destino: 'Puerto Ingeniero White',
            estado: 'finalizado',
            id_camion: 1,
            id_acoplado: 1,
            id_chofer: 1,
            id_cliente: 1,
        },
        {
            id_viaje: 2,
            fecha_carga: '2026-11-28',
            remito: '0001-00004524',
            kgs: 25000,
            kms_recorridos: 340,
            destino: 'Trenque Lauquen',
            estado: 'en_curso',
            id_camion: 2,
            id_acoplado: 2,
            id_chofer: 2,
            id_cliente: 2,
        },
        {
            id_viaje: 3,
            fecha_carga: '2026-11-30',
            remito: '0001-00004526',
            kgs: 26500,
            kms_recorridos: 640,
            destino: 'Buenos Aires',
            estado: 'pendiente',
            id_camion: 1,
            id_acoplado: 1,
            id_chofer: 1,
            id_cliente: 3,
        },
    ],

    reparaciones: [
        {
            id_reparacion: 1,
            fecha_ingreso: '2026-11-25',
            fecha_reparado: null,
            costo: 485000,
            descripcion: 'Cambio de embrague y revisión de caja de cambios',
            estado: 'en_proceso',
            id_camion: 3,
            id_acoplado: null,
        },
        {
            id_reparacion: 2,
            fecha_ingreso: '2026-11-10',
            fecha_reparado: '2026-11-12',
            costo: 165000,
            descripcion: 'Recambio de cintas de freno y control de ejes',
            estado: 'finalizada',
            id_camion: null,
            id_acoplado: 1,
        },
    ],

    ingresos: [
        {
            id_ingreso: 1,
            id_viaje: 1,
            id_cliente: 1,
            concepto: 'Flete cerealero Remito 0001-00004521',
            monto: 1250000,
            fecha: '2026-11-27',
            metodo_pago: 'Transferencia',
            estado: 'cobrado',
        },
        {
            id_ingreso: 2,
            id_viaje: 2,
            id_cliente: 2,
            concepto: 'Transporte harina a granel Remito 0001-00004524',
            monto: 980000,
            fecha: '2026-11-29',
            metodo_pago: 'Cheque 30 días',
            estado: 'pendiente',
        },
    ],

    gastos: [
        {
            id_gasto: 1,
            categoria: 'Combustible',
            descripcion: 'Carga gasoil YPF Ruta 33 (380 lts)',
            monto: 435000,
            fecha: '2026-11-26',
            estado: 'pagado',
            id_camion: 1,
            id_viaje: 1,
            id_acoplado: null,
            id_reparacion: null,
        },
        {
            id_gasto: 2,
            categoria: 'Mantenimiento',
            descripcion: 'Repuestos kit de embrague Actros 2651',
            monto: 485000,
            fecha: '2026-11-25',
            estado: 'pendiente',
            id_camion: 3,
            id_viaje: null,
            id_acoplado: null,
            id_reparacion: 1,
        },
        {
            id_gasto: 3,
            categoria: 'Peajes',
            descripcion: 'Peajes corredor vial Ruta 5',
            monto: 28500,
            fecha: '2026-11-28',
            estado: 'pagado',
            id_camion: 2,
            id_viaje: 2,
            id_acoplado: 2,
            id_reparacion: null,
        },
    ],

    incidencias: [
        {
            id_incidencia: 1,
            descripcion: 'Demora de 2 horas en descarga por congestión en playa portuaria',
            fecha_hora: '2026-11-26T16:30:00.000Z',
            id_viaje: 1,
        },
        {
            id_incidencia: 2,
            descripcion: 'Pinchadura de neumático trasero derecho en Ruta 33 Km 140',
            fecha_hora: '2026-11-28T11:15:00.000Z',
            id_viaje: 2,
        },
    ],
};