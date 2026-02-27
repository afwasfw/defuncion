require('dotenv').config();
const express = require('express');
const cors = require('cors');
const sql = require('mssql');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Configuración de Azure SQL Database
const sqlConfig = {
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    server: process.env.DB_SERVER,
    pool: {
        max: 10,
        min: 0,
        idleTimeoutMillis: 30000
    },
    options: {
        encrypt: true, // necesario para Azure
        trustServerCertificate: false
    }
};

app.post('/api/insertar', async (req, res) => {
    let pool;
    try {
        pool = await sql.connect(sqlConfig);
        const {
            dni, sexo, edad, estado_civil, nivel_instruccion, etnia,
            departamento, provincia, distrito, fecha, año, mes,
            tipo_lugar, institucion, muerte_violenta, tipo_seguro
        } = req.body;

        const request = pool.request();

        request.input('dni', sql.VarChar, dni);
        request.input('sexo', sql.VarChar, sexo);
        request.input('edad', sql.Int, edad);
        request.input('estado_civil', sql.VarChar, estado_civil);
        request.input('nivel_instruccion', sql.VarChar, nivel_instruccion);
        request.input('etnia', sql.VarChar, etnia);
        request.input('departamento', sql.VarChar, departamento);
        request.input('provincia', sql.VarChar, provincia);
        request.input('distrito', sql.VarChar, distrito);
        request.input('fecha', sql.Date, fecha);
        request.input('año', sql.Int, año);
        request.input('mes', sql.Int, mes);
        request.input('tipo_lugar', sql.VarChar, tipo_lugar);
        request.input('institucion', sql.VarChar, institucion);
        request.input('muerte_violenta', sql.VarChar, muerte_violenta);
        request.input('tipo_seguro', sql.VarChar, tipo_seguro);

        // TODO: Asegúrate de que el nombre de la tabla coincida con tu base de datos (aquí 'RegistroMortalidad')
        const query = `
            INSERT INTO [dbo].[data] (
                dni, sexo, edad, estado_civil, nivel_instruccion, etnia,
                departamento, provincia, distrito, fecha, año, mes,
                tipo_lugar, institucion, muerte_violenta, tipo_seguro
            ) VALUES (
                @dni, @sexo, @edad, @estado_civil, @nivel_instruccion, @etnia,
                @departamento, @provincia, @distrito, @fecha, @año, @mes,
                @tipo_lugar, @institucion, @muerte_violenta, @tipo_seguro
            )
        `;

        await request.query(query);
        res.status(200).json({ message: 'Registro insertado exitosamente en Azure SQL Database' });
    } catch (err) {
        console.error('Error de base de datos:', err);
        res.status(500).json({ error: 'Error al insertar en la base de datos', details: err.message });
    } finally {
        if (pool) pool.close();
    }
});

// Obtener todos los registros (GET)
app.get('/api/registros', async (req, res) => {
    let pool;
    try {
        pool = await sql.connect(sqlConfig);
        const result = await pool.request().query('SELECT * FROM [dbo].[data] ORDER BY id DESC');
        res.status(200).json(result.recordset);
    } catch (err) {
        console.error('Error al obtener registros:', err);
        res.status(500).json({ error: 'Error al obtener los datos de la base de datos' });
    } finally {
        if (pool) pool.close();
    }
});

// Actualizar un registro (PUT)
app.put('/api/registros/:id', async (req, res) => {
    let pool;
    try {
        pool = await sql.connect(sqlConfig);
        const { id } = req.params;
        const {
            dni, sexo, edad, estado_civil, nivel_instruccion, etnia,
            departamento, provincia, distrito, fecha, año, mes,
            tipo_lugar, institucion, muerte_violenta, tipo_seguro
        } = req.body;

        const request = pool.request();
        request.input('id', sql.Int, id);
        request.input('dni', sql.VarChar, dni);
        request.input('sexo', sql.VarChar, sexo);
        request.input('edad', sql.Int, edad);
        request.input('estado_civil', sql.VarChar, estado_civil);
        request.input('nivel_instruccion', sql.VarChar, nivel_instruccion);
        request.input('etnia', sql.VarChar, etnia);
        request.input('departamento', sql.VarChar, departamento);
        request.input('provincia', sql.VarChar, provincia);
        request.input('distrito', sql.VarChar, distrito);
        request.input('fecha', sql.Date, fecha);
        request.input('año', sql.Int, año);
        request.input('mes', sql.Int, mes);
        request.input('tipo_lugar', sql.VarChar, tipo_lugar);
        request.input('institucion', sql.VarChar, institucion);
        request.input('muerte_violenta', sql.VarChar, muerte_violenta);
        request.input('tipo_seguro', sql.VarChar, tipo_seguro);

        const query = `
            UPDATE [dbo].[data] SET 
                dni = @dni, sexo = @sexo, edad = @edad, estado_civil = @estado_civil, 
                nivel_instruccion = @nivel_instruccion, etnia = @etnia, departamento = @departamento, 
                provincia = @provincia, distrito = @distrito, fecha = @fecha, año = @año, mes = @mes,
                tipo_lugar = @tipo_lugar, institucion = @institucion, muerte_violenta = @muerte_violenta, 
                tipo_seguro = @tipo_seguro
            WHERE id = @id
        `;

        await request.query(query);
        res.status(200).json({ message: 'Registro actualizado exitosamente' });
    } catch (err) {
        console.error('Error al actualizar registro:', err);
        res.status(500).json({ error: 'Error al actualizar en la base de datos', details: err.message });
    } finally {
        if (pool) pool.close();
    }
});

// Eliminar un registro (DELETE)
app.delete('/api/registros/:id', async (req, res) => {
    let pool;
    try {
        pool = await sql.connect(sqlConfig);
        const { id } = req.params;
        const request = pool.request();
        request.input('id', sql.Int, id);
        await request.query('DELETE FROM [dbo].[data] WHERE id = @id');
        res.status(200).json({ message: 'Registro eliminado exitosamente' });
    } catch (err) {
        console.error('Error al eliminar registro:', err);
        res.status(500).json({ error: 'Error al eliminar en la base de datos', details: err.message });
    } finally {
        if (pool) pool.close();
    }
});

app.listen(port, () => {
    console.log(`Servidor ejecutándose de forma local en http://localhost:${port}`);
});
