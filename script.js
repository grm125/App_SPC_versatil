document.addEventListener('DOMContentLoaded', () => {
    // Vistas
    const initialView = document.getElementById('initial-data-view');
    const measurementView = document.getElementById('measurement-view');

    // Formulario Inicial
    const initialForm = document.getElementById('initial-form');
    const addDimensionBtn = document.getElementById('add-dimension-btn');
    const dimensionsContainer = document.getElementById('dimensions-container');
    
    // Controles Configuración Avanzada
    const unlockSettingsBtn = document.getElementById('unlock-settings-btn');
    const advancedPanel = document.getElementById('advanced-panel');
    const saveSessionBtn = document.getElementById('save-session-btn');
    const savePermanentBtn = document.getElementById('save-permanent-btn');

    // Vista de Medición
    const headerInfo = document.getElementById('header-info');
    const measurementTitle = document.getElementById('measurement-title');
    const alarmMessage = document.getElementById('alarm-message');
    const checkBtn = document.getElementById('check-btn');
    const undoBtn = document.getElementById('undo-btn');
    const downloadBtn = document.getElementById('download-btn');
    const failureCounterSpan = document.getElementById('failure-counter');
    const resetOrderBtn = document.getElementById('reset-order-btn');
    
    // Contenedores Dinámicos
    const dynamicChartsContainer = document.getElementById('dynamic-charts-container');
    const dynamicInputsContainer = document.getElementById('dynamic-inputs-container');
    const dynamicStatusResults = document.getElementById('dynamic-status-results');

    // --- ENLACE CON EL MÓDULO DE HARDWARE AUTOMATIZADO ---
    const connectHwBtn = document.getElementById('connect-hw-btn');
    if (connectHwBtn) {
        connectHwBtn.addEventListener('click', () => {
            if (typeof connectMeasureDevice === 'function') {
                connectMeasureDevice();
            }
        });
    }

    // Crear dinámicamente el botón de "Nueva Orden"
    const newOrderBtn = document.createElement('button');
    newOrderBtn.type = 'button';
    newOrderBtn.id = 'new-order-btn';
    newOrderBtn.style.backgroundColor = '#64748b';
    newOrderBtn.style.marginTop = '15px';
    newOrderBtn.disabled = true; 
    newOrderBtn.style.opacity = '0.5';
    newOrderBtn.style.cursor = 'not-allowed';
    measurementView.appendChild(newOrderBtn);
    
    const generalStatus = document.getElementById('general-status');
    const langBtn = document.getElementById('lang-btn');
    
    let dimensionCharts = []; 

    // Cargar parámetros iniciales desde localStorage
    const savedFrequency = localStorage.getItem('spc_freq');
    const savedAlarmCount = localStorage.getItem('spc_alarm_count');
    const savedOvalityLimit = localStorage.getItem('spc_ovality_limit');
    const savedMaxFailures = localStorage.getItem('spc_max_failures');

    // Inicialización de clave dinámica desde persistencia local
    let currentAdminPassword = localStorage.getItem('spc_admin_password') || '1234';

    // Estado de la Aplicación
    let state = {
        currentLang: 'no', 
        config: {},
        measurements: [], 
        piecesToMeasure: [],
        currentPieceIndex: 0,
        failureCount: 0,
        isAlarmMode: false,
        alarmQueue: [],
        systemParams: {
            frequency: savedFrequency ? parseInt(savedFrequency) : 30,
            retrospectiveCount: savedAlarmCount ? parseInt(savedAlarmCount) : 29,
            ovalityLimit: savedOvalityLimit ? parseFloat(savedOvalityLimit) : 0.02,
            maxFailures: savedMaxFailures ? parseInt(savedMaxFailures) : 3
        },
        lastStateSnapshot: null,
        excelDownloaded: false
    };

    document.getElementById('setting-frequency').value = state.systemParams.frequency;
    document.getElementById('setting-alarm-count').value = state.systemParams.retrospectiveCount;
    document.getElementById('setting-ovality-limit').value = state.systemParams.ovalityLimit;
    document.getElementById('setting-max-failures').value = state.systemParams.maxFailures;

    const translations = {
        no: {
            app_title: "SPC Prosesskontroll",
            config_title: "Konfigurasjon av Produksjonsordre",
            lbl_component: "Komponent- / Artikkelnummer:",
            lbl_order: "Ordrenummer:",
            lbl_machine: "Maskin:",
            lbl_instrument: "Måleinstrumentnummer:",
            lbl_pieces: "Totalt antall deler i ordren:",
            dimensions_title: "Dimensjoner som skal måles",
            ph_dim_tool: "Verktøy",
            ph_dim_instrument: "Instrument",
            ph_nominal: "Nominell",
            ph_tol_min: "MIN",
            ph_tol_max: "MAKS",
            opt_abs: "Absolutt",
            opt_dev: "Avvik",
            lbl_chk_ovality: "Ovalitet",
            btn_add_dim: "+ Legg til en annen dimensjon",
            btn_start: "Start måleprosess",
            btn_check: "Kontroller og lagre måling",
            btn_undo: "Angre siste måling (Korriger feil)",
            btn_advanced_settings: "Avanserte innstillinger (Passord)",
            advanced_title: "Systemparamatere",
            lbl_set_freq: "Målefrekvens (1 hver X deler):",
            lbl_set_alarm_count: "Retrospektive deler ved feil:",
            lbl_set_ovality: "Maksimal Ovalitetsgrense:",
            lbl_set_max_failures: "Maksimalt antall feil før stopp:",
            btn_save_session: "Lagre kun for denne ordren",
            btn_save_permanent: "Fiks endring permanent",
            results_title: "Resultater",
            lbl_res_tolerance: "Toleranse",
            lbl_res_ovality: "Ovalitet",
            lbl_res_general: "Generelt resultat:",
            lbl_failures: "Registrerte feil:",
            lbl_of: "av",
            btn_download: "Prosess fullført - Last ned data (Excel)",
            btn_new_order: "Start a New Production Order",
            btn_reset_order: "Nullstill og rediger",
            alert_no_routine: "For et parti på {total} deler er rutinemessig måling ikke nødvendig.",
            alert_started: "Prosess startet. Det vil bli målt {count} prøvedeler.",
            alert_missing_fields: "Vennligst oppgi alle nødvendige mål for {name}.",
            alert_missing_p1: "Vennligst oppgi måleverdien for P1.",
            alert_no_data: "Det finnes ingen data å laste ned.",
            alert_pwd_prompt: "Skriv inn passord for avanserte innstillinger:",
            alert_pwd_fail: "Feil passord! Tilgang avvist.",
            alert_undo_done: "Siste måling er slettet.",
            alert_param_session: "Parametere oppdatert for denne ordren.",
            alert_param_permanent: "Parametere lagret permanent i systemet.",
            title_alarm: "ALARM: Måler retrospektiv del #{piece}",
            msg_alarm: "Alarmmodus active. Måler {count} gjenstående deler.",
            title_normal: "Måler prøvedel #{piece}",
            lbl_header_info: "Ordre: {order} | Komponent: {component} | Antall deler: {total}",
            status_ok: "OK",
            status_fail: "FEIL",
            status_approved: "GODKJENT",
            status_rejected: "AVVIST",
            title_stopped: "PROSESS STOPPET",
            msg_stopped: "<strong>KRAV TIL PROSESSFEIL ER NÅDD. STOPP MASKINEN UMIDDELBART!</strong><br>Kontakt kvalitetsleder.",
            title_completed: "PROSESS FULLFØRT",
            msg_completed: "Alle prøvemålinger er fullført med suksess."
        },
        en: {
            app_title: "Advanced SPC Process Control",
            config_title: "Production Order Configuration",
            lbl_component: "Component / Article Number:",
            lbl_order: "Order Number:",
            lbl_machine: "Machine:",
            lbl_instrument: "Measurement Instrument Number:",
            lbl_pieces: "Total Number of Pieces in Order:",
            dimensions_title: "Dimensions to Measure",
            ph_dim_tool: "Tool",
            ph_dim_instrument: "Instrument",
            ph_nominal: "Nominal",
            ph_tol_min: "MIN",
            ph_tol_max: "MAX",
            opt_abs: "Absolute",
            opt_dev: "Deviation",
            lbl_chk_ovality: "Ovality",
            btn_add_dim: "+ Add another dimension",
            btn_start: "Start Measurement Process",
            btn_check: "Check and Save Measurement",
            btn_undo: "Undo Last Measurement (Correct Mistake)",
            btn_advanced_settings: "Advanced Settings (Password)",
            advanced_title: "System Parameters",
            lbl_set_freq: "Measurement Frequency (1 every X pieces):",
            lbl_set_alarm_count: "Retrospective pieces on failure:",
            lbl_set_ovality: "Maximum Ovality Limit:",
            lbl_set_max_failures: "Maximum allowed failures before stop:",
            btn_save_session: "Save only for this order",
            btn_save_permanent: "Fix changes permanently",
            results_title: "Results",
            lbl_res_tolerance: "Tolerance",
            lbl_res_ovality: "Ovality",
            lbl_res_general: "General Result:",
            lbl_failures: "Registered Failures:",
            lbl_of: "of",
            btn_download: "Process Finished - Download Data (Excel)",
            btn_new_order: "Start a New Production Order",
            btn_reset_order: "Reset and Edit",
            alert_no_routine: "For a batch of {total} pieces, routine measurement is not required.",
            alert_started: "Process started. {count} sample pieces will be measured.",
            alert_missing_fields: "Please enter all required measurements for {name}.",
            alert_missing_p1: "Please enter the measurement value for P1.",
            alert_no_data: "No data available for download.",
            alert_pwd_prompt: "Enter password for advanced settings:",
            alert_pwd_fail: "Incorrect password. Access denied.",
            alert_undo_done: "Last measurement removed.",
            alert_param_session: "Parameters updated for this order only.",
            alert_param_permanent: "Parameters saved permanently in the system.",
            title_alarm: "ALERT: Measuring Retrospective Piece #{piece}",
            msg_alarm: "Alarm Mode active. Measuring {count} pending pieces.",
            title_normal: "Measuring Sample Piece #{piece}",
            lbl_header_info: "Order: {order} | Component: {component} | Total pieces: {total}",
            status_ok: "OK",
            status_fail: "FAIL",
            status_approved: "APPROVED",
            status_rejected: "REJECTED",
            title_stopped: "PROCESS STOPPED",
            msg_stopped: "<strong>FAILURE LIMIT REACHED. STOP THE MACHINE IMMEDIATELY!</strong><br>Contact the quality supervisor.",
            title_completed: "PROCESS COMPLETED",
            msg_completed: "All sample measurements have been successfully completed."
        }
    };

    function updateDimensionLabels() {
        const lang = state.currentLang;
        document.querySelectorAll('#dimensions-container .dimension-group').forEach((group, index) => {
            const currentNumber = index + 1;
            group.setAttribute('data-index', currentNumber);
            group.querySelector('.dimension-label-auto').textContent = `Dim ${currentNumber}`;
            
            const removePlaceholder = group.querySelector('.remove-btn-placeholder');
            removePlaceholder.innerHTML = '';
            if (currentNumber > 1) {
                const removeBtn = document.createElement('button');
                removeBtn.type = 'button';
                removeBtn.className = 'remove-dimension-btn';
                removeBtn.textContent = '×';
                removeBtn.addEventListener('click', () => {
                    group.remove();
                    updateDimensionLabels();
                });
                removePlaceholder.appendChild(removeBtn);
            }
        });
    }

    addDimensionBtn.addEventListener('click', () => {
        const lang = state.currentLang;
        const newDimensionGroup = document.createElement('div');
        newDimensionGroup.classList.add('dimension-group');
        newDimensionGroup.innerHTML = `
            <span class="dimension-label-auto"></span>
            <input type="text" placeholder="${translations[lang]['ph_dim_tool']}" class="dimension-tool" required>
            <input type="text" placeholder="${translations[lang]['ph_dim_instrument']}" class="dimension-instrument" required>
            <input type="text" placeholder="${translations[lang]['ph_nominal']}" class="nominal-value" required>
            <div class="tolerance-type-select">
                <select class="tolerance-mode-select">
                    <option value="absolute">${translations[lang]['opt_abs']}</option>
                    <option value="deviation">${translations[lang]['opt_dev']}</option>
                </select>
            </div>
            <input type="text" placeholder="${translations[lang]['ph_tol_min']}" class="tolerance-min" required>
            <input type="text" placeholder="${translations[lang]['ph_tol_max']}" class="tolerance-max" required>
            <div class="checkbox-group">
                <label class="chk-label">
                    <input type="checkbox" class="measure-ovality-chk" checked>
                    <span>${translations[lang]['lbl_chk_ovality']}</span>
                </label>
            </div>
            <div class="remove-btn-placeholder"></div>
        `;
        dimensionsContainer.appendChild(newDimensionGroup);
        updateDimensionLabels();
    });
    
    initialForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const lang = state.currentLang;
        
        state.config = {
            component: document.getElementById('component-number').value,
            order: document.getElementById('order-number').value,
            machine: document.getElementById('machine').value,
            totalPieces: parseInt(document.getElementById('num-pieces').value),
            dimensions: []
        };
        
        document.querySelectorAll('#dimensions-container .dimension-group').forEach((group, index) => {
            const nominalVal = parseFloat(group.querySelector('.nominal-value').value.replace(/[^0-9.,-]/g, '').replace(',', '.'));
            const minTolRaw = parseFloat(group.querySelector('.tolerance-min').value.replace(/[^0-9.,-]/g, '').replace(',', '.'));
            const maxTolRaw = parseFloat(group.querySelector('.tolerance-max').value.replace(/[^0-9.,-]/g, '').replace(',', '.'));
            const mode = group.querySelector('.tolerance-mode-select').value;
            const measureOvality = group.querySelector('.measure-ovality-chk').checked;

            let finalMin = minTolRaw;
            let finalMax = maxTolRaw;

            if (mode === 'deviation') {
                finalMin = nominalVal + minTolRaw; 
                finalMax = nominalVal + maxTolRaw; 
            }

            state.config.dimensions.push({
                id: index,
                name: `Dim ${index + 1}`,
                tool: group.querySelector('.dimension-tool').value,
                instrument: group.querySelector('.dimension-instrument').value,
                nominal: nominalVal,
                min: finalMin,
                max: finalMax,
                mode: mode,
                minRaw: minTolRaw,
                maxRaw: maxTolRaw,
                measureOvality: measureOvality
            });
        });
        
        const total = state.config.totalPieces;
        const freq = state.systemParams.frequency;
        state.piecesToMeasure = [];
        for (let i = freq; i <= total; i += freq) {
            state.piecesToMeasure.push(i);
        }
        
        if (state.piecesToMeasure.length === 0 && total > 0) {
             alert(translations[lang]['alert_no_routine'].replace('{total}', total));
             return;
        }

        alert(translations[lang]['alert_started'].replace('{count}', state.piecesToMeasure.length));
        
        initialView.classList.add('hidden');
        measurementView.classList.remove('hidden');
        
        state.excelDownloaded = false;
        newOrderBtn.disabled = true;
        newOrderBtn.style.opacity = '0.5';

        buildDynamicUI();
        initCharts(); 
        setupMeasurementUI();
    });
    
    function buildDynamicUI() {
        const lang = state.currentLang;
        dynamicChartsContainer.innerHTML = '';
        dynamicInputsContainer.innerHTML = '';
        dynamicStatusResults.innerHTML = '';

        if (!state.config || !Array.isArray(state.config.dimensions)) return;

        state.config.dimensions.forEach((dim) => {
            const wrapper = document.createElement('div');
            wrapper.className = "dimension-ui-section";
            
            const nominalFormatted = dim.nominal ? dim.nominal.toString().replace('.', ',') : '-';
            const lblNominal = lang === 'no' ? 'Nominell' : 'Nominal';
            
            wrapper.innerHTML = `<h3>${dim.name} (Verktøy: ${dim.tool} | Inst: ${dim.instrument}) <span style="margin-left:12px; background-color:#1e293b; padding:3px 8px; border-radius:4px; font-size:0.9em; border: 1px solid #475569; color:#3b82f6;">${lblNominal}: ${nominalFormatted}</span></h3>`;

            const chartsWrapper = document.createElement('div');
            chartsWrapper.className = dim.measureOvality ? "charts-wrapper" : "charts-wrapper full-width-chart";
            
            const holderSpc = document.createElement('div');
            holderSpc.className = "chart-container";
            holderSpc.innerHTML = `<canvas id="spcChart-${dim.id}"></canvas>`;
            chartsWrapper.appendChild(holderSpc);

            if (dim.measureOvality) {
                const holderOval = document.createElement('div');
                holderOval.className = "chart-container";
                holderOval.innerHTML = `<canvas id="ovalityChart-${dim.id}"></canvas>`;
                chartsWrapper.appendChild(holderOval);
            }
            wrapper.appendChild(chartsWrapper);
            dynamicChartsContainer.appendChild(wrapper);

            const inputSection = document.createElement('div');
            inputSection.className = "dimension-inputs-block";
            inputSection.innerHTML = `<h4>Måleverdier for <strong>${dim.name}</strong>:</h4>`;
            
            const inputsGrid = document.createElement('div');
            inputsGrid.className = "form-grid-measure";
            
            let htmlInputs = `<div class="form-group"><label class="p1-dyn-lbl">Mål 1 (P1):</label><input type="text" inputmode="decimal" class="measure-input-field" data-dim="${dim.id}" data-point="1" required></div>`;
            if (dim.measureOvality) {
                htmlInputs += `
                <div class="form-group"><label class="p2-dyn-lbl">Mål 2 (P2):</label><input type="text" inputmode="decimal" class="measure-input-field" data-dim="${dim.id}" data-point="2" required></div>
                <div class="form-group"><label class="p3-dyn-lbl">Mål 3 (P3):</label><input type="text" inputmode="decimal" class="measure-input-field" data-dim="${dim.id}" data-point="3" required></div>`;
            }
            inputsGrid.innerHTML = htmlInputs;
            inputSection.appendChild(inputsGrid);
            dynamicInputsContainer.appendChild(inputSection);

            const statusBlock = document.createElement('div');
            statusBlock.className = "dim-status-report";
            statusBlock.innerHTML = `
                <p><strong class="tol-dyn-lbl">${translations[lang]['lbl_res_tolerance'] || 'Toleranse'} ${dim.name}:</strong> <span id="status-tol-${dim.id}">-</span></p>
                ${dim.measureOvality ? `<p><strong class="oval-dyn-lbl">${translations[lang]['lbl_res_ovality'] || 'Ovalitet'} ${dim.name}:</strong> <span id="status-oval-${dim.id}">-</span></p>` : ''}
            `;
            dynamicStatusResults.appendChild(statusBlock);
        });
    }

    function initCharts() {
        dimensionCharts = [];
        if (typeof Chart === 'undefined') {
            console.warn("[SPC Core] Chart.js is not loaded. Skipping graphical rendering.");
            return;
        }
        if (!state.config || !Array.isArray(state.config.dimensions)) return;

        state.config.dimensions.forEach((dim) => {
            const elSpc = document.getElementById(`spcChart-${dim.id}`);
            if (!elSpc) return;

            const ctxSpc = elSpc.getContext('2d');
            const spcInstance = new Chart(ctxSpc, {
                type: 'line',
                data: {
                    labels: [], 
                    datasets: [
                        { data: [], borderColor: '#3b82f6', backgroundColor: 'rgba(59, 130, 246, 0.1)', borderWidth: 2, tension: 0.1, fill: false },
                        { data: [], borderColor: '#22c55e', borderDash: [5, 5], borderWidth: 2, pointRadius: 0, fill: false },
                        { data: [], borderColor: '#ef4444', borderDash: [5, 5], borderWidth: 2, pointRadius: 0, fill: false },
                        { data: [], borderColor: '#ef4444', borderDash: [5, 5], borderWidth: 2, pointRadius: 0, fill: false }
                    ]
                },
                options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } } }
            });

            let ovalityInstance = null;
            const elOval = document.getElementById(`ovalityChart-${dim.id}`);
            if (dim.measureOvality && elOval) {
                const ctxOval = elOval.getContext('2d');
                ovalityInstance = new Chart(ctxOval, {
                    type: 'line',
                    data: {
                        labels: [],
                        datasets: [
                            { data: [], borderColor: '#c084fc', backgroundColor: 'rgba(192, 132, 252, 0.1)', borderWidth: 2, tension: 0.1, fill: false },
                            { data: [], borderColor: '#ef4444', borderDash: [5, 5], borderWidth: 2, pointRadius: 0, fill: false }
                        ]
                    },
                    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: false } }, scales: { y: { min: 0 } } }
                });
            }

            dimensionCharts.push({ id: dim.id, spc: spcInstance, ovality: ovalityInstance });
        });
    }

    function updateChartsData(pieceNumber, dimId, mean, oval) {
        if (typeof Chart === 'undefined' || dimensionCharts.length === 0) return;
        const charObj = dimensionCharts.find(c => c.id === dimId);
        const dimConfig = state.config.dimensions.find(d => d.id === dimId);
        if (!charObj || !dimConfig) return;

        const labelStr = `#${pieceNumber}`;
        charObj.spc.data.labels.push(labelStr);
        charObj.spc.data.datasets[0].data.push(mean);
        charObj.spc.data.datasets[1].data.push(dimConfig.nominal);
        charObj.spc.data.datasets[2].data.push(dimConfig.max);
        charObj.spc.data.datasets[3].data.push(dimConfig.min);
        charObj.spc.update();

        if (dimConfig.measureOvality && charObj.ovality) {
            charObj.ovality.data.labels.push(labelStr);
            charObj.ovality.data.datasets[0].data.push(oval);
            charObj.ovality.data.datasets[1].data.push(state.systemParams.ovalityLimit);
            charObj.ovality.update();
        }
    }

    checkBtn.addEventListener('click', () => {
        checkBtn.disabled = true;
        checkBtn.style.opacity = '0.5';
        checkBtn.style.cursor = 'not-allowed';

        const lang = state.currentLang;
        let allDimensionsOk = true;
        
        const currentPieceNum = state.isAlarmMode ? state.alarmQueue[0] : state.piecesToMeasure[state.currentPieceIndex];
        if (!currentPieceNum) {
            checkBtn.disabled = false;
            checkBtn.style.opacity = '1';
            checkBtn.style.cursor = 'pointer';
            return;
        }

        let currentPieceData = {
            pieceNumber: currentPieceNum,
            timestamp: new Date().toISOString(),
            dimensionsReadings: []
        };

        for (let dim of state.config.dimensions) {
            const p1_el = document.querySelector(`.measure-input-field[data-dim="${dim.id}"][data-point="1"]`);
            const cleanP1Raw = p1_el ? p1_el.value.replace(/[^0-9.,-]/g, '').replace(',', '.') : '';
            const p1 = parseFloat(cleanP1Raw);

            if (isNaN(p1)) {
                alert(translations[lang]['alert_missing_p1'] || 'P1 error');
                checkBtn.disabled = false;
                checkBtn.style.opacity = '1';
                checkBtn.style.cursor = 'pointer';
                return;
            }

            let readings = [p1];
            let ovality = 0;
            let isOvalityOk = true;

            if (dim.measureOvality) {
                const p2_el = document.querySelector(`.measure-input-field[data-dim="${dim.id}"][data-point="2"]`);
                const p3_el = document.querySelector(`.measure-input-field[data-dim="${dim.id}"][data-point="3"]`);
                
                const cleanP2Raw = p2_el ? p2_el.value.replace(/[^0-9.,-]/g, '').replace(',', '.') : '';
                const cleanP3Raw = p3_el ? p3_el.value.replace(/[^0-9.,-]/g, '').replace(',', '.') : '';
                
                const p2 = parseFloat(cleanP2Raw);
                const p3 = parseFloat(cleanP3Raw);

                if (isNaN(p2) || isNaN(p3)) {
                    alert((translations[lang]['alert_missing_fields'] || '').replace('{name}', dim.name));
                    checkBtn.disabled = false;
                    checkBtn.style.opacity = '1';
                    checkBtn.style.cursor = 'pointer';
                    return;
                }
                readings = [p1, p2, p3];
                ovality = Math.max(...readings) - Math.min(...readings);
                isOvalityOk = ovality <= state.systemParams.ovalityLimit;
            }

            const isTolOk = readings.every(m => m >= dim.min && m <= dim.max);
            const isDimValid = isTolOk && isOvalityOk;
            if (!isDimValid) allDimensionsOk = false;

            const meanCalculated = readings.reduce((s, v) => s + v, 0) / readings.length;

            currentPieceData.dimensionsReadings.push({
                dimId: dim.id,
                name: dim.name,
                tool: dim.tool,
                instrument: dim.instrument,
                nominal: dim.nominal,
                min: dim.min,
                max: dim.max,
                p1: p1,
                p2: dim.measureOvality ? readings[1] : null,
                p3: dim.measureOvality ? readings[2] : null,
                mean: meanCalculated,
                ovality: dim.measureOvality ? ovality : null,
                tolStatus: isTolOk ? "OK" : "FAIL",
                ovalStatus: dim.measureOvality ? (isOvalityOk ? "OK" : "FAIL") : "N/A",
                generalStatus: isDimValid ? "APPROVED" : "REJECTED"
            });

            const tolSpan = document.getElementById(`status-tol-${dim.id}`);
            if (tolSpan) {
                tolSpan.textContent = isTolOk ? (translations[lang]['status_ok'] || 'OK') : (translations[lang]['status_fail'] || 'FAIL');
                tolSpan.className = isTolOk ? "ok" : "fail";
            }

            const ovalSpan = document.getElementById(`status-oval-${dim.id}`);
            if (dim.measureOvality && ovalSpan) {
                ovalSpan.textContent = `${ovality.toFixed(4)} - ${isOvalityOk ? (translations[lang]['status_ok'] || 'OK') : (translations[lang]['status_fail'] || 'FAIL')}`;
                ovalSpan.className = isOvalityOk ? "ok" : "fail";
            }
        }

        state.lastStateSnapshot = JSON.parse(JSON.stringify({
            isAlarmMode: state.isAlarmMode,
            alarmQueue: state.alarmQueue,
            currentPieceIndex: state.currentPieceIndex,
            failureCount: state.failureCount
        }));

        generalStatus.textContent = allDimensionsOk ? (translations[lang]['status_approved'] || 'APPROVED') : (translations[lang]['status_rejected'] || 'REJECTED');
        generalStatus.className = allDimensionsOk ? "ok" : "fail";

        state.measurements.push(currentPieceData);
        currentPieceData.dimensionsReadings.forEach(dr => {
            updateChartsData(currentPieceData.pieceNumber, dr.dimId, dr.mean, dr.ovality);
        });

        if (typeof checkAndTriggerTrendAlerts === 'function') {
            checkAndTriggerTrendAlerts(state.config, state);
        }

        if (!allDimensionsOk) {
            state.failureCount++;
        }

        if (state.failureCount >= state.systemParams.maxFailures) {
            stopMachine();
            return;
        }

        if (allDimensionsOk) {
            if (state.isAlarmMode) {
                state.alarmQueue.shift(); 
                if (state.alarmQueue.length === 0) {
                    state.isAlarmMode = false;
                }
            } else {
                state.currentPieceIndex++; 
            }
        } else {
            if (!state.isAlarmMode) {
                state.isAlarmMode = true;
                state.alarmQueue = [];
                const failedPiece = state.piecesToMeasure[state.currentPieceIndex];
                const stepsBack = state.systemParams.retrospectiveCount;
                for (let i = 1; i <= stepsBack; i++) {
                    const pieceToMeasure = failedPiece - i;
                    if (pieceToMeasure > 0) state.alarmQueue.push(pieceToMeasure);
                }
                if (state.alarmQueue.length === 0) {
                    state.isAlarmMode = false;
                }
            } else {
                state.alarmQueue.shift();
                if (state.alarmQueue.length === 0) {
                    state.isAlarmMode = false;
                }
            }
        }

        if (typeof saveStateToRecovery === 'function') {
            saveStateToRecovery(state);
        }
        setTimeout(setupMeasurementUI, 2000);
    });

    undoBtn.addEventListener('click', () => {
        if (state.measurements.length === 0 || !state.lastStateSnapshot) return;
        const lang = state.currentLang;

        state.measurements.pop();
        state.isAlarmMode = state.lastStateSnapshot.isAlarmMode;
        state.alarmQueue = state.lastStateSnapshot.alarmQueue;
        state.currentPieceIndex = state.lastStateSnapshot.currentPieceIndex;
        state.failureCount = state.lastStateSnapshot.failureCount;
        state.lastStateSnapshot = null;

        dimensionCharts.forEach(c => {
            if (c.spc && c.spc.data) {
                c.spc.data.labels.pop();
                c.spc.data.datasets.forEach(ds => ds.data.pop());
                c.spc.update();
            }
            if (c.ovality && c.ovality.data) {
                c.ovality.data.labels.pop();
                c.ovality.data.datasets.forEach(ds => ds.data.pop());
                c.ovality.update();
            }
        });

        alert(translations[lang]['alert_undo_done'] || 'Undo completed');
        
        if (typeof saveStateToRecovery === 'function') {
            saveStateToRecovery(state);
        }
        setupMeasurementUI();
    });

    if (resetOrderBtn) {
        resetOrderBtn.addEventListener('click', () => {
            if (typeof disconnectDevice === 'function') {
                disconnectDevice();
            }

            document.querySelectorAll('.measure-input-field').forEach(el => el.disabled = false);
            checkBtn.disabled = false;
            checkBtn.style.backgroundColor = '';
            checkBtn.style.cursor = '';

            state.measurements = [];
            state.piecesToMeasure = [];
            state.alarmQueue = [];
            state.currentPieceIndex = 0;
            state.failureCount = 0;
            state.isAlarmMode = false;
            state.lastStateSnapshot = null;
            state.excelDownloaded = false;

            if (typeof clearRecoverySession === 'function') {
                clearRecoverySession();
            }

            measurementView.classList.add('hidden');
            downloadBtn.classList.add('hidden');
            initialView.classList.remove('hidden');
            updateLanguageUI();
        });
    }

    function setupMeasurementUI() {
        const lang = state.currentLang;
        document.querySelectorAll('.measure-input-field').forEach(input => input.value = '');
        generalStatus.textContent = '-';
        generalStatus.className = '';
        alarmMessage.classList.add('hidden');

        if (state.config && Array.isArray(state.config.dimensions)) {
            state.config.dimensions.forEach(dim => {
                const eTol = document.getElementById(`status-tol-${dim.id}`);
                const eOval = document.getElementById(`status-oval-${dim.id}`);
                if (eTol) { eTol.textContent = '-'; eTol.className = ''; }
                if (dim.measureOvality && eOval) { eOval.textContent = '-'; eOval.className = ''; }
            });
        }

        if (state.failureCount >= state.systemParams.maxFailures) {
            checkBtn.disabled = true;
            checkBtn.style.backgroundColor = '#555';
            checkBtn.style.opacity = '0.5';
            checkBtn.style.cursor = 'not-allowed';
            
            downloadBtn.classList.remove('hidden');
            downloadBtn.disabled = false;
            downloadBtn.style.opacity = '1';
            downloadBtn.style.cursor = 'pointer';

            if (state.measurements.length > 0) {
                undoBtn.disabled = false;
                undoBtn.className = "undo-active";
            }
        } else {
            checkBtn.disabled = false;
            checkBtn.style.backgroundColor = '';
            checkBtn.style.opacity = '1';
            checkBtn.style.cursor = 'pointer';

            if (state.measurements.length > 0) {
                undoBtn.disabled = false;
                undoBtn.className = "undo-active";
            } else {
                undoBtn.disabled = true;
                undoBtn.className = "undo-inactive";
            }
        }

        const txtOf = translations[lang]['lbl_of'] || 'av';
        failureCounterSpan.textContent = `${state.failureCount} ${txtOf} ${state.systemParams.maxFailures}`;

        if (state.currentPieceIndex >= state.piecesToMeasure.length && !state.isAlarmMode) {
            endProcess();
            return;
        }

        const currentPiece = state.isAlarmMode ? state.alarmQueue[0] : state.piecesToMeasure[state.currentPieceIndex];
        
        if (state.isAlarmMode) {
            measurementTitle.textContent = (translations[lang]['title_alarm'] || '').replace('{piece}', currentPiece);
            alarmMessage.innerHTML = (translations[lang]['msg_alarm'] || '').replace('{count}', state.alarmQueue.length);
            alarmMessage.className = 'alarm-mode';
            alarmMessage.classList.remove('hidden');
        } else {
            measurementTitle.textContent = (translations[lang]['title_normal'] || '').replace('{piece}', currentPiece);
        }

        if (headerInfo) {
            headerInfo.textContent = (translations[lang]['lbl_header_info'] || '')
                .replace('{order}', state.config.order || '-')
                .replace('{component}', state.config.component || '-')
                .replace('{total}', state.config.totalPieces || '-');
        }
        
        const firstInput = document.querySelector('.measure-input-field');
        if (firstInput) firstInput.focus();
    }

    function stopMachine() {
        const lang = state.currentLang;
        measurementTitle.textContent = translations[lang]['title_stopped'] || 'STOPPET';
        alarmMessage.innerHTML = translations[lang]['msg_stopped'] || 'STOP';
        alarmMessage.className = 'stop-machine';
        alarmMessage.classList.remove('hidden'); 
        
        checkBtn.disabled = true;
        checkBtn.style.backgroundColor = '#555';
        checkBtn.style.cursor = 'not-allowed';
        
        undoBtn.disabled = false; 
        undoBtn.className = "undo-active";
        
        downloadBtn.classList.remove('hidden');
        downloadBtn.disabled = false;
        downloadBtn.style.display = 'block'; 
        downloadBtn.style.opacity = '1';
        downloadBtn.style.cursor = 'pointer';
        
        if (typeof saveStateToRecovery === 'function') {
            saveStateToRecovery(state);
        }

        if (typeof sendFactoryAlert === 'function') {
            sendFactoryAlert(state.config, state);
        } else {
            console.warn("[SPC Core] Alarmskriptet factory-alerts.js ble ikke funnet.");
        }
    }

    function deleteOldPwdInputs() {
        const adminOld = document.getElementById('admin-old-pwd');
        const adminNew = document.getElementById('admin-new-pwd');
        if (adminOld) adminOld.value = '';
        if (adminNew) adminNew.value = '';
    }

    function endProcess() {
         const lang = state.currentLang;
         measurementTitle.textContent = translations[lang]['title_completed'] || 'FULLFØRT';
         alarmMessage.textContent = translations[lang]['msg_completed'] || 'Completed';
         alarmMessage.classList.remove('hidden');
         alarmMessage.className = 'ok';
         document.querySelectorAll('.measure-input-field').forEach(el => el.disabled = true);
         checkBtn.disabled = true;
         downloadBtn.classList.remove('hidden');
    }

    newOrderBtn.addEventListener('click', () => {
        if (!state.excelDownloaded) return; 
        initialForm.reset();
        document.querySelectorAll('#dimensions-container .dimension-group').forEach((g, idx) => {
            if (idx > 0) g.remove();
        });
        updateDimensionLabels();
        document.querySelectorAll('.measure-input-field').forEach(el => el.disabled = false);
        checkBtn.disabled = false;

        state.measurements = [];
        state.piecesToMeasure = [];
        state.alarmQueue = [];
        state.currentPieceIndex = 0;
        state.failureCount = 0;
        state.isAlarmMode = false;
        state.lastStateSnapshot = null;
        state.excelDownloaded = false;

        measurementView.classList.add('hidden');
        downloadBtn.classList.add('hidden');
        initialView.classList.remove('hidden');
        updateLanguageUI();
    });

    function calculateSPC_ForDim(dimId) {
        let values = [];
        state.measurements.forEach(m => {
            const dr = m.dimensionsReadings.find(d => d.dimId === dimId);
            if (dr) {
                values.push(dr.p1);
                if (dr.p2 !== null && dr.p2 !== undefined) values.push(dr.p2, dr.p3);
            }
        });

        if (values.length === 0) return { cp: "-", cpk: "-", pp: "-", ppk: "-", mean: "-", stdDev: "-" };
        const dimConfig = state.config.dimensions.find(d => d.id === dimId);
        const USL = dimConfig.max;
        const LSL = dimConfig.min;

        const N = values.length;
        const mean = values.reduce((a, b) => a + b, 0) / N;
        
        const variance = N > 1 ? values.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / (N - 1) : 0;
        const stdDevGlobal = Math.sqrt(variance);

        if (stdDevGlobal === 0) {
            return { cp: "N/A", cpk: "N/A", pp: "N/A", ppk: "N/A", mean: mean.toFixed(4), stdDev: "0.0000" };
        }

        const pp = (USL - LSL) / (6 * stdDevGlobal);
        const ppu = (USL - mean) / (3 * stdDevGlobal);
        const ppl = (mean - LSL) / (3 * stdDevGlobal);
        const ppk = Math.min(ppu, ppl);

        let sumRange = 0;
        let subgroupCount = 0;
        
        state.measurements.forEach(m => {
            const dr = m.dimensionsReadings.find(d => d.dimId === dimId);
            if (dr && dimConfig.measureOvality) {
                let readings = [dr.p1, dr.p2, dr.p3].filter(v => v !== null && !isNaN(v));
                if (readings.length > 1) {
                    sumRange += (Math.max(...readings) - Math.min(...readings));
                    subgroupCount++;
                }
            }
        });

        let sigmaWithin = stdDevGlobal; 
        if (subgroupCount > 0) {
            const avgRange = sumRange / subgroupCount;
            const d2 = 1.693; 
            sigmaWithin = avgRange / d2;
        }

        const cp = sigmaWithin > 0 ? (USL - LSL) / (6 * sigmaWithin) : 0;
        const cpu = sigmaWithin > 0 ? (USL - mean) / (3 * sigmaWithin) : 0;
        const cpl = sigmaWithin > 0 ? (mean - LSL) / (3 * sigmaWithin) : 0;
        const cpk = sigmaWithin > 0 ? Math.min(cpu, cpl) : 0;

        return { 
            cp: cp > 0 ? cp.toFixed(2) : "N/A", 
            cpk: cp > 0 ? cpk.toFixed(2) : "N/A", 
            pp: pp.toFixed(2), 
            ppk: ppk.toFixed(2), 
            mean: mean.toFixed(4), 
            stdDev: stdDevGlobal.toFixed(4) 
        };
    }

    function updateLanguageUI() {
        const lang = state.currentLang;
        document.querySelectorAll('[data-translate]').forEach(el => {
            const key = el.getAttribute('data-translate');
            if (translations[lang][key]) el.innerHTML = translations[lang][key];
        });

        document.querySelectorAll('[data-translate-placeholder]').forEach(el => {
            const key = el.getAttribute('data-translate-placeholder');
            if (translations[lang][key]) el.setAttribute('placeholder', translations[lang][key]);
        });

        langBtn.textContent = lang === 'no' ? 'English' : 'Norsk';
        newOrderBtn.textContent = translations[lang]['btn_new_order'];
        if (resetOrderBtn) resetOrderBtn.textContent = translations[lang]['btn_reset_order'];

        if (initialView.classList.contains('hidden')) {
            document.querySelectorAll('.p1-dyn-lbl').forEach(el => el.textContent = lang === 'no' ? 'Mål 1 (P1):' : 'Measurement 1 (P1):');
            document.querySelectorAll('.p2-dyn-lbl').forEach(el => el.textContent = lang === 'no' ? 'Mål 2 (P2):' : 'Measurement 2 (P2):');
            document.querySelectorAll('.p3-dyn-lbl').forEach(el => el.textContent = lang === 'no' ? 'Mål 3 (P3):' : 'Measurement 3 (P3):');
            document.querySelectorAll('.tol-dyn-lbl').forEach(el => el.textContent = translations[lang]['lbl_res_tolerance']);
            document.querySelectorAll('.oval-dyn-lbl').forEach(el => el.textContent = translations[lang]['lbl_res_ovality']);
            
            if (state.failureCount >= state.systemParams.maxFailures) {
                measurementTitle.textContent = translations[lang]['title_stopped'];
                alarmMessage.innerHTML = translations[lang]['msg_stopped'];
            } else if (state.currentPieceIndex >= state.piecesToMeasure.length && !state.isAlarmMode) {
                measurementTitle.textContent = translations[lang]['title_completed'];
                alarmMessage.textContent = translations[lang]['msg_completed'];
            } else {
                const currentPiece = state.isAlarmMode ? state.alarmQueue[0] : state.piecesToMeasure[state.currentPieceIndex];
                measurementTitle.textContent = state.isAlarmMode ? (translations[lang]['title_alarm'] || '').replace('{piece}', currentPiece) : (translations[lang]['title_normal'] || '').replace('{piece}', currentPiece);
            }
        } else {
            document.querySelectorAll('#dimensions-container .dimension-group').forEach(group => {
                group.querySelector('.dimension-tool').setAttribute('placeholder', translations[lang]['ph_dim_tool']);
                group.querySelector('.dimension-instrument').setAttribute('placeholder', translations[lang]['ph_dim_instrument']);
                group.querySelector('.nominal-value').setAttribute('placeholder', translations[lang]['ph_nominal']);
                group.querySelector('.tolerance-min').setAttribute('placeholder', translations[lang]['ph_tol_min']);
                group.querySelector('.tolerance-max').setAttribute('placeholder', translations[lang]['ph_tol_max']);
                group.querySelector('.tolerance-mode-select option[value="absolute"]').textContent = translations[lang]['opt_abs'];
                group.querySelector('.tolerance-mode-select option[value="deviation"]').textContent = translations[lang]['opt_dev'];
                group.querySelector('.checkbox-group span').textContent = translations[lang]['lbl_chk_ovality'];
            });
        }
    }

    langBtn.addEventListener('click', () => {
        state.currentLang = state.currentLang === 'no' ? 'en' : 'no';
        updateLanguageUI();
    });

    unlockSettingsBtn.addEventListener('click', () => {
        const lang = state.currentLang;
        const passwordInput = prompt(translations[lang]['alert_pwd_prompt']);
        
        if (passwordInput === currentAdminPassword) {
            advancedPanel.classList.remove('hidden');
            unlockSettingsBtn.classList.add('hidden');
            deleteOldPwdInputs();
        } else if (passwordInput !== null) {
            alert(translations[lang]['alert_pwd_fail']);
        }
    });

    saveSessionBtn.addEventListener('click', () => {
        const lang = state.currentLang;
        
        state.systemParams.frequency = parseInt(document.getElementById('setting-frequency').value) || 30;
        state.systemParams.retrospectiveCount = parseInt(document.getElementById('setting-alarm-count').value) || 29;
        state.systemParams.ovalityLimit = parseFloat(document.getElementById('setting-ovality-limit').value.replace(/[^0-9.,-]/g, '').replace(',', '.')) || 0.02;
        state.systemParams.maxFailures = parseInt(document.getElementById('setting-max-failures').value) || 3;

        const oldP = document.getElementById('admin-old-pwd').value;
        const newP = document.getElementById('admin-new-pwd').value;
        if (oldP || newP) {
            if (oldP === currentAdminPassword) {
                if (newP.trim() !== '') {
                    currentAdminPassword = newP;
                    localStorage.setItem('spc_admin_password', newP);
                    alert(lang === 'no' ? 'Passord oppdatert for økten!' : 'Password updated for this session!');
                }
            } else {
                alert(translations[lang]['alert_pwd_fail']);
                return;
            }
        }

        alert(translations[lang]['alert_param_session']);
        advancedPanel.classList.add('hidden');
        unlockSettingsBtn.classList.remove('hidden');
        deleteOldPwdInputs();
    });

    savePermanentBtn.addEventListener('click', () => {
        const lang = state.currentLang;

        const freq = document.getElementById('setting-frequency').value;
        const alarmCount = document.getElementById('setting-alarm-count').value;
        const ovality = document.getElementById('setting-ovality-limit').value.replace(/[^0-9.,-]/g, '').replace(',', '.');
        const maxFailures = document.getElementById('setting-max-failures').value;

        state.systemParams.frequency = parseInt(freq) || 30;
        state.systemParams.retrospectiveCount = parseInt(alarmCount) || 29;
        state.systemParams.ovalityLimit = parseFloat(ovality) || 0.02;
        state.systemParams.maxFailures = parseInt(maxFailures) || 3;

        localStorage.setItem('spc_freq', freq);
        localStorage.setItem('spc_alarm_count', alarmCount);
        localStorage.setItem('spc_ovality_limit', ovality);
        localStorage.setItem('spc_max_failures', maxFailures);

        const oldP = document.getElementById('admin-old-pwd').value;
        const newP = document.getElementById('admin-new-pwd').value;
        if (oldP || newP) {
            if (oldP === currentAdminPassword) {
                if (newP.trim() !== '') {
                    currentAdminPassword = newP;
                    localStorage.setItem('spc_admin_password', newP);
                }
            } else {
                alert(translations[lang]['alert_pwd_fail']);
                return;
            }
        }

        alert(translations[lang]['alert_param_permanent']);
        advancedPanel.classList.add('hidden');
        unlockSettingsBtn.classList.remove('hidden');
        deleteOldPwdInputs();
    });

    // REESTRUCTURACIÓN COMPLETA EXCEL BLINDADO: Se inyecta la columna de gráfica en celda y formateo mso-number para fechas
    downloadBtn.addEventListener('click', () => {
        const lang = state.currentLang;
        if (state.measurements.length === 0) return;

        const fileName = `${state.config.order || 'SPC'}_SPC_Report.xls`;
        const formatNum = (num) => num !== null && num !== undefined ? num.toString().replace('.', ',') : '-';
        const isoDate = state.measurements[0].timestamp.substring(0, 10);

        let excelWorkbook = `
        <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
        <head>
        <meta http-equiv="Content-Type" content="text/html; charset=utf-8">
        <style>
            table { border-collapse: collapse; }
            td, th { border: 1px solid #cbd5e1; font-family: Arial, sans-serif; font-size: 10pt; padding: 6px; }
            .main-header { font-weight: bold; background-color: #1e3a8a; color: white; text-align: center; }
            .sec-header { font-weight: bold; background-color: #475569; color: white; }
            .bold-label { font-weight: bold; background-color: #f1f5f9; color: #334155; text-align: left; }
            .title-bar { font-weight: bold; font-size: 13pt; background-color: #0f172a; color: white; text-align: center; }
            .separator-col { border: none; background-color: #ffffff; width: 40px; }
            
            /* Clases analíticas para prevenir la conversión automática a fecha y forzar tipos numéricos */
            .num-2d { text-align: right; mso-number-format:"0\\.00"; }
            .num-4d { text-align: right; mso-number-format:"0\\.0000"; }
            .txt-forced { text-align: center; mso-number-format:"\\@"; }
            
            /* Clases de trazabilidad gráfica inline preexistentes */
            .excel-chart-limit { font-family: monospace; font-size: 10pt; color: #ef4444; font-weight: bold; text-align: center; }
            .excel-chart-spc { font-family: monospace; font-size: 10pt; color: #2563eb; font-weight: bold; text-align: center; }
            .excel-chart-spc-alarm { font-family: monospace; font-size: 10pt; color: #b91c1c; font-weight: bold; text-align: center; }
        </style>
        </head>
        <body>
        <table>`;

        excelWorkbook += `<tr>`;
        state.config.dimensions.forEach((dim, idx) => {
            if (idx > 0) excelWorkbook += `<th class="separator-col"></th>`;
            excelWorkbook += `<th colspan="17" class="title-bar">SPC PROCESS REPORT - ${dim.name.toUpperCase()}</th>`;
        });
        excelWorkbook += `</tr>`;

        excelWorkbook += `<tr class="main-header">`;
        state.config.dimensions.forEach((dim, idx) => {
            if (idx > 0) excelWorkbook += `<th class="separator-col"></th>`;
            excelWorkbook += `
                <th>Timestamp</th>
                <th>Time</th>
                <th>Verktøy</th>
                <th>Måleinstrument</th>
                <th>Tol MIN</th>
                <th>Tol MAKS</th>
                <th>Del Nr.</th>
                <th>P1</th>
                <th>P2</th>
                <th>P3</th>
                <th>Gjennomsnitt (μ)</th>
                <th>Ovalitet</th>
                <th>Status Tol</th>
                <th>Status Oval</th>
                <th>Resultat</th>
                <th>Modus</th>
                <th>Grafisk Trend (MIN vs MAKS)</th>`;
        });
        excelWorkbook += `</tr>`;

        state.measurements.forEach(m => {
            excelWorkbook += `<tr>`;
            state.config.dimensions.forEach((dim, idx) => {
                if (idx > 0) excelWorkbook += `<td class="separator-col"></td>`;
                
                const dr = m.dimensionsReadings.find(d => d.dimId === dim.id);
                const timeStr = m.timestamp.substring(11, 19);
                
                if (dr) {
                    // CÓDIGO DE GRÁFICA EN CELDA: Se calcula la dispersión en una escala de 14 ranuras monodespacio
                    let trendStr = '-';
                    let trendClass = m.isAlarmMode ? 'excel-chart-spc-alarm' : 'excel-chart-spc';
                    
                    if (dr.min !== dr.max && !isNaN(dr.mean)) {
                        const slots = 14;
                        const centerSlot = 7;
                        let pos = Math.round(((dr.mean - dr.min) / (dr.max - dr.min)) * slots);
                        
                        if (pos < 0) {
                            trendStr = '◀ [OUT]';
                            trendClass = 'excel-chart-limit';
                        } else if (pos > slots) {
                            trendStr = '[OUT] ▶';
                            trendClass = 'excel-chart-limit';
                        } else {
                            let track = [];
                            for(let s = 0; s <= slots; s++) {
                                if (s === pos) track.push('●');
                                else if (s === centerSlot) track.push('|');
                                else track.push('·');
                            }
                            trendStr = `[${track.join('')}]`;
                        }
                    }

                    excelWorkbook += `
                        <td class="txt-forced">${m.timestamp.substring(0,10)}</td>
                        <td class="txt-forced">${timeStr}</td>
                        <td class="txt-forced">${dr.tool}</td>
                        <td class="txt-forced">${dr.instrument}</td>
                        <td class="num-2d">${formatNum(dr.min)}</td>
                        <td class="num-2d">${formatNum(dr.max)}</td>
                        <td class="txt-forced" style="font-weight:bold;">#${m.pieceNumber}</td>
                        <td class="num-2d">${formatNum(dr.p1)}</td>
                        <td class="num-2d">${formatNum(dr.p2)}</td>
                        <td class="num-2d">${formatNum(dr.p3)}</td>
                        <td class="num-4d" style="background-color: #f0fdf4; font-weight: bold;">${formatNum(dr.mean.toFixed(4))}</td>
                        <td class="num-4d" style="background-color: #faf5ff;">${formatNum(dr.ovality !== null ? dr.ovality.toFixed(4) : null)}</td>
                        <td class="txt-forced" style="font-weight: bold;">${dr.tolStatus}</td>
                        <td class="txt-forced">${dr.ovalStatus}</td>
                        <td class="txt-forced" style="font-weight: bold;">${dr.generalStatus}</td>
                        <td class="txt-forced">${m.isAlarmMode ? 'ALARM' : 'NORMAL'}</td>
                        <td class="${trendClass}">${trendStr}</td>`;
                } else {
                    excelWorkbook += `<td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td><td></td>`;
                }
            });
            excelWorkbook += `</tr>`;
        });

        excelWorkbook += `<tr><td colspan="${state.config.dimensions.length * 18}" style="border:none; height:30px;"></td></tr>`;

        excelWorkbook += `<tr>`;
        state.config.dimensions.forEach((dim, idx) => {
            if (idx > 0) excelWorkbook += `<th class="separator-col"></th>`;
            excelWorkbook += `<th colspan="4" class="title-bar">STATISTISK PROSESSKONTROLL (SPC) STATS</th><th colspan="13" style="border:none;"></th>`;
        });
        excelWorkbook += `</tr>`;

        const statRows = [
            { labelL: "Dato", valL: isoDate, labelR: "Cp (Korttid-Maskin)", calc: (k) => k.cp, style: "font-weight:bold; color:#16a34a;" },
            { labelL: "Ordrenummer", valL: state.config.order, labelR: "Cpk (Korttid-Kapasitet)", calc: (k) => k.cpk, style: "font-weight:bold; color:#1e40af;" },
            { labelL: "Artikkelnummer", valL: state.config.component, labelR: "Pp (Langtid-Ytelse)", calc: (k) => k.pp, style: "color:#475569;" },
            { labelL: "Maskin", valL: state.config.machine, labelR: "Ppk (Langtid-Ytelse)", calc: (k) => k.ppk, style: "font-weight:bold; color:#b91c1c;" },
            { labelL: "Prosess-Snitt (μ)", valL: "CALC_AVERAGE", labelR: "Standardavvik (s)", calc: (k) => k.stdDev, style: "" }
        ];

        statRows.forEach((row, rIdx) => {
            excelWorkbook += `<tr>`;
            state.config.dimensions.forEach((dim, idx) => {
                if (idx > 0) excelWorkbook += `<td class="separator-col"></td>`;
                const kpis = calculateSPC_ForDim(dim.id);
                
                let valL_current = row.valL;
                let valR_current = row.calc(kpis);
                
                if (row.valL === "CALC_AVERAGE") {
                    valL_current = formatNum(kpis.mean);
                }

                let cellClass = "num-4d";
                let finalValR = valR_current;

                if (row.labelR.includes("Cp") || row.labelR.includes("Pp")) {
                    cellClass = "num-2d";
                }

                if (typeof finalValR === 'string') {
                    if (finalValR === "-" || finalValR === "N/A") {
                        cellClass = "txt-forced";
                    } else {
                        finalValR = finalValR.replace('.', ','); // Forzar coma regional para que Excel lo asimile como número real
                    }
                } else if (typeof finalValR === 'number') {
                    finalValR = formatNum(finalValR);
                }

                excelWorkbook += `
                    <td class="bold-label" style="width:130px;">${row.labelL}</td>
                    <td class="txt-forced">${valL_current}</td>
                    <td class="bold-label" style="width:130px;">${row.labelR}</td>
                    <td class="${cellClass}" style="${row.style}">${finalValR}</td>
                    <td colspan="13" style="border:none;"></td>`;
            });
            excelWorkbook += `</tr>`;
        });

        excelWorkbook += `
        </table>
        </body>
        </html>`;

        const blob = new Blob([excelWorkbook], { type: 'application/vnd.ms-excel;charset=utf-8;' });
        const link = document.createElement("a");
        const url = URL.createObjectURL(blob);
        link.setAttribute("href", url);
        link.setAttribute("download", fileName);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        state.excelDownloaded = true;
        if (typeof clearRecoverySession === 'function') {
            clearRecoverySession(); 
        }

        newOrderBtn.disabled = false;
        newOrderBtn.style.opacity = '1';
        newOrderBtn.style.backgroundColor = '#0284c7'; 
    });

    updateDimensionLabels();
    updateLanguageUI();

    // Interceptor anticaídas tolerante a fallos eléctricos en planta (Cold-start recovery sync)
    try {
        if (typeof checkInterruptedSession === 'function') {
            const interruptedSession = checkInterruptedSession();
            if (interruptedSession && interruptedSession.config && Array.isArray(interruptedSession.config.dimensions)) {
                state.config = interruptedSession.config;
                state.measurements = interruptedSession.measurements || [];
                state.piecesToMeasure = interruptedSession.piecesToMeasure || [];
                state.currentPieceIndex = interruptedSession.currentPieceIndex || 0;
                state.failureCount = interruptedSession.failureCount || 0;
                state.isAlarmMode = interruptedSession.isAlarmMode || false;
                state.alarmQueue = interruptedSession.alarmQueue || [];
                state.lastStateSnapshot = interruptedSession.lastStateSnapshot || null;

                initialView.classList.add('hidden');
                measurementView.classList.remove('hidden');

                buildDynamicUI();
                initCharts();
                
                if (Array.isArray(state.measurements)) {
                    state.measurements.forEach(m => {
                        if (m && Array.isArray(m.dimensionsReadings)) {
                            m.dimensionsReadings.forEach(dr => {
                                updateChartsData(m.pieceNumber, dr.dimId, dr.mean, dr.ovality);
                            });
                        }
                    });
                }
                setupMeasurementUI();
            }
        }
    } catch (recoveryError) {
        console.error("[SPC Recovery System] Fallo al restaurar la sesión colgada:", recoveryError);
        if (typeof clearRecoverySession === 'function') {
            clearRecoverySession();
        }
    }
});