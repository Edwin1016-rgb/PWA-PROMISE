// ============================================================
//  app.js  Demostración de Promesas con flujo de pago
// ============================================================

// Escenario activo: 'success' | 'offline' | 'invalid'
let escenario = 'success';

// 
//  LAS 3 PROMESAS SIMULADAS
// 

/**
 * PROMESA 1  Validar datos del formulario.
 *
 * Simula revisar que los campos no estén vacíos.
 * resolve  datos correctos
 * reject   algún campo vacío
 */
function validarDatos(datos) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {

      if (!datos.nombre || !datos.cedula || !datos.tarjeta || !datos.cvv) {
        reject({ mensaje: 'Campos incompletos. Por favor llena todos los datos.' });
      } else {
        resolve({ mensaje: 'Datos validados correctamente.' });
      }

    }, 800);
  });
}

/**
 * PROMESA 2  Verificar conexión a internet.
 *
 * resolve  hay conexión
 * reject   sin conexión (escenario "offline")
 */
function verificarConexion() {
  return new Promise((resolve, reject) => {
    setTimeout(() => {

      if (escenario === 'offline') {
        reject({ mensaje: 'Sin conexión a internet. Verifica tu red e intenta de nuevo.' });
      } else {
        resolve({ mensaje: 'Conexión verificada.' });
      }

    }, 800);
  });
}

/**
 * PROMESA 3  Procesar el pago con el banco.
 *
 * resolve  banco aprueba el pago
 * reject   banco rechaza la tarjeta (escenario "invalid")
 */
function procesarPago(datos) {
  return new Promise((resolve, reject) => {
    setTimeout(() => {

      if (escenario === 'invalid') {
        reject({ mensaje: 'Tarjeta rechazada por el banco. Verifica los datos de tu tarjeta.' });
      } else {
        resolve({
          mensaje: '¡Pago aprobado!',
          id: 'TXN-' + Date.now().toString(36).toUpperCase(),
          monto: '$549.97'
        });
      }

    }, 1000);
  });
}

// 
//  ORQUESTADOR  Encadena las 3 promesas en secuencia
// 

/**
 * Ejecuta las promesas una tras otra con async/await.
 *
 * Si CUALQUIER promesa rechaza  el catch captura el error
 * y muestra el mensaje correspondiente.
 */
async function iniciarPago() {
  const datos = {
    nombre:  document.getElementById('nombre').value.trim(),
    cedula:  document.getElementById('cedula').value.trim(),
    tarjeta: document.getElementById('tarjeta').value.trim(),
    cvv:     document.getElementById('cvv').value.trim()
  };

  // Preparar UI
  limpiarLog();
  document.getElementById('btn-pagar').disabled = true;

  try {

    // PASO 1
    log(' Paso 1/3  Validando datos...');
    const r1 = await validarDatos(datos);
    logOk(' ' + r1.mensaje);

    // PASO 2
    log(' Paso 2/3  Verificando conexión...');
    const r2 = await verificarConexion();
    logOk(' ' + r2.mensaje);

    // PASO 3
    log(' Paso 3/3  Procesando con el banco...');
    const r3 = await procesarPago(datos);
    logOk(' ' + r3.mensaje);

    // Escenario A: Pago exitoso
    mostrarResultado('exito', ' ¡Compra registrada exitosamente!\nID: ' + r3.id + '\nMonto: ' + r3.monto);

  } catch (error) {

    // Escenarios B y C: alguna promesa rechazó
    logError(' ' + error.mensaje);
    mostrarResultado('error', ' ' + error.mensaje);

  } finally {
    document.getElementById('btn-pagar').disabled = false;
  }
}

// 
//  FUNCIONES DE UI
// 

function mostrarResultado(tipo, texto) {
  const caja = document.getElementById('resultado');
  caja.className = 'resultado ' + tipo;
  caja.textContent = texto;
  caja.style.display = 'block';
}

function log(texto) {
  const li = document.createElement('li');
  li.className = 'step-pending';
  li.textContent = texto;
  document.getElementById('log-pasos').appendChild(li);
}

function logOk(texto) {
  const li = document.createElement('li');
  li.className = 'step-ok';
  li.textContent = texto;
  document.getElementById('log-pasos').appendChild(li);
}

function logError(texto) {
  const li = document.createElement('li');
  li.className = 'step-error';
  li.textContent = texto;
  document.getElementById('log-pasos').appendChild(li);
}

function limpiarLog() {
  document.getElementById('log-pasos').innerHTML = '';
  const caja = document.getElementById('resultado');
  caja.style.display = 'none';
  caja.className = 'resultado';
}

// 
//  EVENTOS
// 
document.addEventListener('DOMContentLoaded', () => {

  // Botones de escenario
  document.querySelectorAll('.btn-escenario').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.btn-escenario').forEach(b => b.classList.remove('activo'));
      btn.classList.add('activo');
      escenario = btn.dataset.escenario;
      limpiarLog();
    });
  });

  // Formulario
  document.getElementById('form-pago').addEventListener('submit', e => {
    e.preventDefault();
    iniciarPago();
  });

});

// ============================================================
//  REGISTRO DEL SERVICE WORKER
// ============================================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js')
      .then(registration => {
        console.log('✅ Service Worker registrado exitosamente:', registration.scope);
        
        // Escuchar mensajes del SW
        navigator.serviceWorker.addEventListener('message', event => {
          console.log('📨 Mensaje del SW:', event.data);
        });
        
        // Detectar actualizaciones del SW
        registration.addEventListener('updatefound', () => {
          console.log('🔄 Nueva versión del Service Worker encontrada');
        });
      })
      .catch(error => {
        console.error('❌ Error al registrar Service Worker:', error);
      });
  });
} else {
  console.warn('⚠️ Service Worker no soportado en este navegador');
}
