/**
 * automation/hardware-reader.js
 * Módulo de adquisición de datos automatizada mediante Web Serial API para SPC.
 */

let port = null;
let reader = null;
let keepReading = true;

/**
 * Inicia la conexión con el instrumento de medición seleccionado por el usuario.
 */
async function connectMeasureDevice() {
    if (!("serial" in navigator)) {
        alert("Web Serial API ikke støttet i denne nettleseren. Vennligst bruk Chrome o.l.");
        return;
    }

    try {
        // Solicita al operario que seleccione el puerto COM del calibre/micrómetro
        port = await navigator.serial.requestPort();
        
        // Configuración estándar para la mayoría de interfaces Mitutoyo/módems serie
        await port.open({ 
            baudRate: 9600, 
            dataBits: 8, 
            stopBits: 1, 
            parity: "none" 
        });

        console.log("[SPC Hardware] Tilkoblet instrument på porten.");
        updateHardwareStatusUI(true);
        
        // Iniciar el bucle asíncrono de escucha en segundo plano
        readDeviceStream();

    } catch (error) {
        console.error("Feil under tilkobling til måleverktøy:", error);
        updateHardwareStatusUI(false);
    }
}

/**
 * Bucle de lectura continuo que procesa los bytes entrantes del hardware.
 */
async function readDeviceStream() {
    const textDecoder = new TextDecoderStream();
    const readableStreamClosed = port.readable.pipeTo(textDecoder.writable);
    const inputStream = textDecoder.readable;
    reader = inputStream.getReader();

    let dataBuffer = "";

    try {
        while (keepReading) {
            const { value, done } = await reader.read();
            if (done) {
                break;
            }
            if (value) {
                dataBuffer += value;
                
                // Los instrumentos suelen terminar la trama con un salto de línea (CR/LF o \n)
                if (dataBuffer.includes("\n") || dataBuffer.includes("\r")) {
                    processHardwareInput(dataBuffer);
                    dataBuffer = ""; // Limpiar búfer para la siguiente lectura
                }
            }
        }
    } catch (error) {
        console.error("Stream-lesefeil fra hardware:", error);
    } finally {
        reader.releaseLock();
    }
}

/**
 * Limpia, extrae el valor numérico de la trama del hardware e interactúa con el DOM.
 * @param {string} rawData - Trama de texto directa del instrumento (Ej: "  01A+0023.456\r").
 */
function processHardwareInput(rawData) {
    // Expresión regular para extraer números decimales (incluyendo signos y puntos/comas)
    const match = rawData.match(/[-+]?[0-9]*[.,]?[0-9]+/);
    if (!match) return;

    let targetValue = match[0];
    
    // CORRECCIÓN SÉNIOR: Entregar siempre formato numérico estándar (punto decimal).
    // Evitamos corromper los strings o inducir errores NaN en operaciones matemáticas complejas.
    targetValue = targetValue.replace(',', '.');

    // Buscar qué celda de entrada de datos está enfocada actualmente por el operario
    const activeInput = document.activeElement;

    if (activeInput && activeInput.classList.contains('measure-input-field')) {
        // Insertar el valor del calibre directo en el campo
        activeInput.value = targetValue;
        
        // Lanzar el evento 'input' de forma manual para asegurar la compatibilidad con validaciones
        activeInput.dispatchEvent(new Event('input', { bubbles: true }));
        
        // Automatización del foco de pantalla: saltar a la siguiente casilla P1 -> P2 -> P3
        focusNextInput(activeInput);
    } else {
        console.warn("[SPC Hardware] Måling mottatt, men ingen inndataboks er aktiv i appen:", targetValue);
    }
}

/**
 * Gestiona el salto de enfoque óptico automático hacia el siguiente campo de medición.
 * @param {HTMLElement} currentInput - Input actual que acaba de recibir el dato.
 */
function focusNextInput(currentInput) {
    const currentDim = currentInput.getAttribute('data-dim');
    const currentPoint = parseInt(currentInput.getAttribute('data-point'));
    
    // Intentar buscar el siguiente punto (ej: de P1 a P2 en la misma dimensión)
    let nextInput = document.querySelector(`.measure-input-field[data-dim="${currentDim}"][data-point="${currentPoint + 1}"]`);
    
    // Si no hay más puntos en esta dimensión, saltar al P1 de la siguiente dimensión configurada
    if (!nextInput) {
        const nextDimId = parseInt(currentDim) + 1;
        nextInput = document.querySelector(`.measure-input-field[data-dim="${nextDimId}"][data-point="1"]`);
    }

    if (nextInput) {
        nextInput.focus();
        nextInput.select(); // Seleccionar texto por si requiere corrección rápida
    } else {
        // Si no hay más casillas vacías en la pantalla, enfocar directamente el botón de validar
        const checkBtn = document.getElementById('check-btn');
        if (checkBtn && !checkBtn.disabled) {
            checkBtn.focus();
        }
    }
}

/**
 * Actualiza visualmente el estado del botón de conexión en la interfaz.
 */
function updateHardwareStatusUI(isConnected) {
    const btn = document.getElementById('connect-hw-btn');
    if (!btn) return;

    if (isConnected) {
        btn.textContent = "⚙️ Instrument Tilkoblet";
        btn.style.backgroundColor = "#16a34a";
    } else {
        btn.textContent = "🔌 Koble til Måleverktøy";
        btn.style.backgroundColor = "#475569";
    }
}

/**
 * Desconecta de forma segura el hardware al salir de la orden de fabricación.
 */
async function disconnectDevice() {
    keepReading = false;
    if (reader) {
        await reader.cancel();
    }
    if (port) {
        await port.close();
    }
    updateHardwareStatusUI(false);
}