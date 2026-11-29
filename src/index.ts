import dotenv from 'dotenv';
import app from './app.js';
import { sequelize } from './config/database.js';
import './models/Usuario.js';
import './models/Chofer.js'
import './models/Ingreso.js';
import './models/Viaje.js';
import './models/Camion.js';
import './models/Cliente.js';
import './models/Gasto.js';
import './models/Reparacion.js';
import './models/Acoplado.js';
import './models/Incidencia.js'
import './models/cardinalidades.model.js';
import { sincronizarTodas } from './services/flota.service.js';

dotenv.config();

let port = 3000;
if (process.env.PORT) {
  port = Number(process.env.PORT);
}

const startServer = async () => {
  try {
    await sequelize.authenticate();
    console.log('Conexión a Neon (PostgreSQL) exitosa.');
    
    await sequelize.sync({ alter: true });
    console.log('Tablas sincronizadas correctamente.');

    await sincronizarTodas();
    setInterval(() => {
      void sincronizarTodas();
    }, 60 * 60 * 1000);

    app.listen(port, () => {
      console.log(`Servidor corriendo en http://localhost:${port}`);
    });
  } catch (error) {
    console.error('Error al conectar con la base de datos:', error);
    process.exit(1);
  }
};

startServer();