const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();

// Inicializar la aplicación Express
const app = express();
const PORT = process.env.PORT || 3000;

// Middlewares
app.use(cors());
app.use(bodyParser.json());

// Servir archivos estáticos de la carpeta frontend
app.use(express.static('frontend'));

// Conectar a la base de datos SQLite y crear la tabla si no existe
const db = new sqlite3.Database('./database.db', (err) => {
  if (err) {
    console.error('Error al abrir la base de datos', err.message);
  } else {
    console.log('Conectado a la base de datos SQLite.');
    db.run(
      `CREATE TABLE IF NOT EXISTS estudiantes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        cedula TEXT NOT NULL UNIQUE,
        nombre TEXT NOT NULL,
        apellido TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        telefono TEXT,
        carrera TEXT NOT NULL,
        semestre INTEGER NOT NULL,
        fecha_ingreso TEXT NOT NULL,
        estado TEXT DEFAULT 'ACTIVO',
        promedio REAL DEFAULT 0.0
      )`,
      (err) => {
        if (err) {
          console.error('Error al crear la tabla', err.message);
        } else {
          console.log('Tabla estudiantes lista.');
          // Insertar datos de prueba si la tabla está vacía
          db.get('SELECT COUNT(*) AS count FROM estudiantes', (err2, row) => {
            if (!err2 && row.count === 0) {
              const insertSql = `INSERT INTO estudiantes (cedula, nombre, apellido, email, telefono, carrera, semestre, fecha_ingreso, estado, promedio)
                                 VALUES
                                 ('1750123456','María','González','maria.gonzalez@espe.edu.ec','0991234567','Ingeniería en Tecnologías de la Información',7,'2022-04-15','ACTIVO',8.75),
                                 ('1750987654','Carlos','Ramírez','carlos.ramirez@espe.edu.ec','0987654321','Ingeniería en Software',5,'2023-04-20','ACTIVO',9.10);
              `;
              db.run(insertSql, (err3) => {
                if (err3) {
                  console.error('Error al insertar datos de prueba', err3.message);
                } else {
                  console.log('Datos de prueba insertados.');
                }
              });
            }
          });
        }
      }
    );
  }
});

// Helper: validar campos requeridos y reglas de negocio básicas
function validateEstudiante(data) {
  const errors = [];
  if (!data.cedula || data.cedula.length !== 10) {
    errors.push('La cédula debe tener 10 dígitos.');
  }
  if (!data.nombre) errors.push('El nombre es obligatorio.');
  if (!data.apellido) errors.push('El apellido es obligatorio.');
  if (!data.email || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) {
    errors.push('El correo electrónico no es válido.');
  }
  if (!data.carrera) errors.push('La carrera es obligatoria.');
  const semestre = parseInt(data.semestre);
  if (isNaN(semestre) || semestre < 1 || semestre > 10) {
    errors.push('El semestre debe estar entre 1 y 10.');
  }
  const promedio = parseFloat(data.promedio);
  if (isNaN(promedio) || promedio < 0 || promedio > 10) {
    errors.push('El promedio debe estar entre 0 y 10.');
  }
  if (!data.fecha_ingreso) {
    errors.push('La fecha de ingreso es obligatoria.');
  }
  return errors;
}

// Ruta raíz para servir la aplicación frontend
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/frontend/index.html');
});

// GET: Obtener todos los estudiantes
app.get('/api/estudiantes', (req, res) => {
  db.all('SELECT * FROM estudiantes', [], (err, rows) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    res.json(rows);
  });
});

// GET: Obtener un estudiante por ID
app.get('/api/estudiantes/:id', (req, res) => {
  const id = req.params.id;
  db.get('SELECT * FROM estudiantes WHERE id = ?', [id], (err, row) => {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (!row) return res.status(404).json({ error: 'Estudiante no encontrado' });
    res.json(row);
  });
});

// POST: Crear un estudiante
app.post('/api/estudiantes', (req, res) => {
  const data = req.body;
  const errors = validateEstudiante(data);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  const sql = `INSERT INTO estudiantes (cedula, nombre, apellido, email, telefono, carrera, semestre, fecha_ingreso, estado, promedio)
               VALUES (?,?,?,?,?,?,?,?,?,?)`;
  const params = [
    data.cedula,
    data.nombre,
    data.apellido,
    data.email,
    data.telefono || '',
    data.carrera,
    parseInt(data.semestre),
    data.fecha_ingreso,
    data.estado || 'ACTIVO',
    parseFloat(data.promedio),
  ];
  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    // devolver el estudiante creado con id
    db.get('SELECT * FROM estudiantes WHERE id = ?', [this.lastID], (err2, row) => {
      if (err2) {
        return res.status(500).json({ error: err2.message });
      }
      res.status(201).json(row);
    });
  });
});

// PUT: Actualizar un estudiante existente
app.put('/api/estudiantes/:id', (req, res) => {
  const id = req.params.id;
  const data = req.body;
  const errors = validateEstudiante(data);
  if (errors.length > 0) {
    return res.status(400).json({ errors });
  }
  const sql = `UPDATE estudiantes SET cedula = ?, nombre = ?, apellido = ?, email = ?, telefono = ?, carrera = ?, semestre = ?, fecha_ingreso = ?, estado = ?, promedio = ? WHERE id = ?`;
  const params = [
    data.cedula,
    data.nombre,
    data.apellido,
    data.email,
    data.telefono || '',
    data.carrera,
    parseInt(data.semestre),
    data.fecha_ingreso,
    data.estado || 'ACTIVO',
    parseFloat(data.promedio),
    id,
  ];
  db.run(sql, params, function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }
    db.get('SELECT * FROM estudiantes WHERE id = ?', [id], (err2, row) => {
      if (err2) {
        return res.status(500).json({ error: err2.message });
      }
      res.json(row);
    });
  });
});

// DELETE: Eliminar un estudiante
app.delete('/api/estudiantes/:id', (req, res) => {
  const id = req.params.id;
  db.run('DELETE FROM estudiantes WHERE id = ?', [id], function (err) {
    if (err) {
      return res.status(500).json({ error: err.message });
    }
    if (this.changes === 0) {
      return res.status(404).json({ error: 'Estudiante no encontrado' });
    }
    res.json({ message: 'Estudiante eliminado correctamente' });
  });
});

// Iniciar el servidor
app.listen(PORT, () => {
  console.log(`Servidor backend escuchando en el puerto ${PORT}`);
});