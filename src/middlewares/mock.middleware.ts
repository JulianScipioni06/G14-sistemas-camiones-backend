import type { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { mockStore, type MockStore } from '../mocks/mockData.js';

type RecursoNombre = keyof MockStore;

const PRIMARY_KEYS: Record<RecursoNombre, string> = {
    usuarios: 'id_usuario',
    choferes: 'id_chofer',
    camiones: 'id_camion',
    acoplados: 'id_acoplado',
    clientes: 'id_cliente',
    viajes: 'id_viaje',
    reparaciones: 'id_reparacion',
    ingresos: 'id_ingreso',
    gastos: 'id_gasto',
    incidencias: 'id_incidencia',
};

const esRecursoValido = (nombre: string): nombre is RecursoNombre => {
    return Object.prototype.hasOwnProperty.call(PRIMARY_KEYS, nombre);
};

const sanitizarUsuario = (item: Record<string, unknown>): Record<string, unknown> => {
    const copia = { ...item };
    delete copia.contrasena_plana;
    delete copia.contrasena;
    return copia;
};

const enriquecerRegistro = (
    recurso: RecursoNombre,
    item: Record<string, unknown>
): Record<string, unknown> => {
    if (recurso === 'usuarios') {
        return sanitizarUsuario(item);
    }

    const copia = { ...item };

    if (recurso === 'choferes' && copia.id_usuario) {
        const u = mockStore.usuarios.find((x) => x.id_usuario === Number(copia.id_usuario));
        if (u) {
            copia.usuario = sanitizarUsuario(u);
        }
    }

    if (recurso === 'viajes') {
        if (copia.id_camion) {
            const c = mockStore.camiones.find((x) => x.id_camion === Number(copia.id_camion));
            if (c) {
                copia.camion = { ...c };
            }
        }
        if (copia.id_acoplado) {
            const a = mockStore.acoplados.find((x) => x.id_acoplado === Number(copia.id_acoplado));
            if (a) {
                copia.acoplado = { ...a };
            }
        }
        if (copia.id_chofer) {
            const ch = mockStore.choferes.find((x) => x.id_chofer === Number(copia.id_chofer));
            if (ch) {
                copia.chofer = { ...ch };
            }
        }
        if (copia.id_cliente) {
            const cl = mockStore.clientes.find((x) => x.id_cliente === Number(copia.id_cliente));
            if (cl) {
                copia.cliente = { ...cl };
            }
        }
    }

    if (recurso === 'reparaciones') {
        if (copia.id_camion) {
            const c = mockStore.camiones.find((x) => x.id_camion === Number(copia.id_camion));
            if (c) {
                copia.camion = { ...c };
            }
        }
        if (copia.id_acoplado) {
            const a = mockStore.acoplados.find((x) => x.id_acoplado === Number(copia.id_acoplado));
            if (a) {
                copia.acoplado = { ...a };
            }
        }
    }

    if (recurso === 'ingresos') {
        if (copia.id_viaje) {
            const v = mockStore.viajes.find((x) => x.id_viaje === Number(copia.id_viaje));
            if (v) {
                copia.viaje = { ...v };
            }
        }
        if (copia.id_cliente) {
            const cl = mockStore.clientes.find((x) => x.id_cliente === Number(copia.id_cliente));
            if (cl) {
                copia.cliente = { ...cl };
            }
        }
    }

    if (recurso === 'gastos') {
        if (copia.id_camion) {
            const c = mockStore.camiones.find((x) => x.id_camion === Number(copia.id_camion));
            if (c) {
                copia.camion = { ...c };
            }
        }
        if (copia.id_viaje) {
            const v = mockStore.viajes.find((x) => x.id_viaje === Number(copia.id_viaje));
            if (v) {
                copia.viaje = { ...v };
            }
        }
        if (copia.id_acoplado) {
            const a = mockStore.acoplados.find((x) => x.id_acoplado === Number(copia.id_acoplado));
            if (a) {
                copia.acoplado = { ...a };
            }
        }
        if (copia.id_reparacion) {
            const r = mockStore.reparaciones.find(
                (x) => x.id_reparacion === Number(copia.id_reparacion)
            );
            if (r) {
                copia.reparacion = { ...r };
            }
        }
    }

    if (recurso === 'incidencias' && copia.id_viaje) {
        const v = mockStore.viajes.find((x) => x.id_viaje === Number(copia.id_viaje));
        if (v) {
            copia.viaje = { ...v };
        }
    }

    return copia;
};

const manejarLoginMock = (req: Request, res: Response) => {
    const { usuario, contrasena } = req.body as { usuario?: string; contrasena?: string };

    if (!usuario || !contrasena) {
        res.status(400).json({
            msg: 'Debe ingresar usuario y contraseña',
            code: 400,
        });
        return;
    }

    const encontrado = mockStore.usuarios.find(
        (u) =>
            String(u.usuario).toLowerCase() === usuario.trim().toLowerCase() &&
            String(u.contrasena_plana) === contrasena
    );

    if (!encontrado) {
        res.status(401).json({
            msg: 'Credenciales inválidas',
            code: 401,
        });
        return;
    }

    let secret = 'clave_super_secreta_g14_2026';
    if (process.env.JWT_SECRET) {
        secret = process.env.JWT_SECRET;
    }

    const idUsuario = Number(encontrado.id_usuario);
    const nombreUsuario = String(encontrado.usuario);
    const rolUsuario = String(encontrado.rol);

    const token = jwt.sign(
        { id_usuario: idUsuario, usuario: nombreUsuario, rol: rolUsuario },
        secret,
        { expiresIn: '8h' }
    );

    res.status(200).json({
        msg: 'Login exitoso (MOCK)',
        code: 200,
        data: {
            token,
            usuario: {
                id_usuario: idUsuario,
                usuario: nombreUsuario,
                rol: rolUsuario,
            },
        },
    });
};

export const mockMiddleware = (req: Request, res: Response, next: NextFunction) => {
    if (process.env.USE_MOCK !== 'true') {
        next();
        return;
    }

    const pathLimpio = req.path.replace(/\/+$/, '');

    if (pathLimpio === '/api/v1/auth/login' && req.method === 'POST') {
        manejarLoginMock(req, res);
        return;
    }

    if (!pathLimpio.startsWith('/api/v1/')) {
        next();
        return;
    }

    const subRuta = pathLimpio.slice('/api/v1/'.length);
    const segmentos = subRuta.split('/');
    const nombreRecurso = segmentos[0] || '';

    if (!esRecursoValido(nombreRecurso)) {
        next();
        return;
    }

    const lista = mockStore[nombreRecurso];
    const pk = PRIMARY_KEYS[nombreRecurso];

    // Colección: /api/v1/:recurso
    if (segmentos.length === 1) {
        if (req.method === 'GET') {
            let page = 1;
            if (req.query.page) {
                page = Math.max(1, Number(req.query.page));
            }

            let limit = 10;
            if (req.query.limit) {
                limit = Math.max(1, Number(req.query.limit));
            }

            let sortBy = pk;
            if (req.query.sortBy) {
                sortBy = String(req.query.sortBy);
            }

            let order = 'DESC';
            if (req.query.order && String(req.query.order).toUpperCase() === 'ASC') {
                order = 'ASC';
            }

            let filtrados = [...lista];

            if (req.query.search) {
                const termino = String(req.query.search).trim().toLowerCase();
                filtrados = filtrados.filter((item) => {
                    return Object.entries(item).some(([clave, valor]) => {
                        if (clave === 'contrasena_plana' || clave === 'contrasena' || valor === null) {
                            return false;
                        }
                        return String(valor).toLowerCase().includes(termino);
                    });
                });
            }

            if (req.query.estado) {
                const estadoFiltro = String(req.query.estado).toLowerCase();
                filtrados = filtrados.filter(
                    (item) => item.estado && String(item.estado).toLowerCase() === estadoFiltro
                );
            }

            filtrados.sort((a, b) => {
                const valA = a[sortBy];
                const valB = b[sortBy];

                if (valA === valB) {
                    return 0;
                }
                if (valA === null || valA === undefined) {
                    return 1;
                }
                if (valB === null || valB === undefined) {
                    return -1;
                }

                let comparacion: number;
                if (typeof valA === 'number' && typeof valB === 'number') {
                    comparacion = valA - valB;
                } else {
                    comparacion = String(valA).localeCompare(String(valB));
                }

                if (order === 'DESC') {
                    return comparacion * -1;
                }
                return comparacion;
            });

            const total = filtrados.length;
            const offset = (page - 1) * limit;
            const paginados = filtrados
                .slice(offset, offset + limit)
                .map((item) => enriquecerRegistro(nombreRecurso, item));

            res.status(200).json({
                msg: 'Ok (MOCK)',
                code: 200,
                total,
                page,
                limit,
                data: paginados,
            });
            return;
        }

        if (req.method === 'POST') {
            const body = { ...(req.body as Record<string, unknown>) };

            let maxId = 0;
            for (const item of lista) {
                const idActual = Number(item[pk]);
                if (!Number.isNaN(idActual) && idActual > maxId) {
                    maxId = idActual;
                }
            }

            const nuevoId = maxId + 1;
            const nuevoRegistro: Record<string, unknown> = {
                ...body,
                [pk]: nuevoId,
            };

            if (nombreRecurso === 'usuarios' && body.contrasena) {
                nuevoRegistro.contrasena_plana = String(body.contrasena);
                delete nuevoRegistro.contrasena;
            }

            lista.push(nuevoRegistro);

            res.status(201).json({
                msg: 'Registro creado correctamente (MOCK)',
                code: 201,
                data: enriquecerRegistro(nombreRecurso, nuevoRegistro),
            });
            return;
        }
    }

    // Elemento individual: /api/v1/:recurso/:id
    if (segmentos.length === 2) {
        const idBuscado = Number(segmentos[1]);
        if (Number.isNaN(idBuscado)) {
            next();
            return;
        }

        const indice = lista.findIndex((item) => Number(item[pk]) === idBuscado);
        const registroActual = lista[indice];

        if (
            req.method === 'GET' ||
            req.method === 'PUT' ||
            req.method === 'PATCH' ||
            req.method === 'DELETE'
        ) {
            if (!registroActual) {
                res.status(404).json({
                    msg: 'Registro no encontrado',
                    code: 404,
                });
                return;
            }

            if (req.method === 'GET') {
                res.status(200).json({
                    msg: 'Ok (MOCK)',
                    code: 200,
                    data: enriquecerRegistro(nombreRecurso, registroActual),
                });
                return;
            }

            if (req.method === 'PUT' || req.method === 'PATCH') {
                const body = { ...(req.body as Record<string, unknown>) };
                delete body[pk];

                if (nombreRecurso === 'usuarios' && body.contrasena) {
                    body.contrasena_plana = String(body.contrasena);
                    delete body.contrasena;
                }

                const actualizado: Record<string, unknown> = {
                    ...registroActual,
                    ...body,
                    [pk]: idBuscado,
                };

                lista[indice] = actualizado;

                res.status(200).json({
                    msg: 'Registro actualizado correctamente (MOCK)',
                    code: 200,
                    data: enriquecerRegistro(nombreRecurso, actualizado),
                });
                return;
            }

            if (req.method === 'DELETE') {
                lista.splice(indice, 1);

                res.status(200).json({
                    msg: 'Registro eliminado correctamente (MOCK)',
                    code: 200,
                });
                return;
            }
        }
    }

    next();
};