#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
herramientas-calidad/consolidar_turnos.py
Tableromester for SPC Kvalitetskontroll - Premium Human utgave (DEFA Stil).
Fullstendig oppdatert for avanserte SPC-indekser (Cp, Cpk, Pp, Ppk).
"""

import os
import glob
import pandas as pd
from bs4 import BeautifulSoup
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side

# KONFIGURASJON AV PRODUKSJONSSTRØM (Rutas de planta)
DIRECTORIO_INFORMES = r"C:\Users\gerardo.molinero\Desktop\App_SPC_versatil\herramientas_calidad\informes_excel"  
ARCHIVO_MAESTRO = "Cuadro_Mando_Calidad_Maestro.xlsx"

def extraer_kpis_de_html_xls(ruta_archivo):
    """
    Parser premium de reportes individuales (.xls HTML) generados por la app PWA.
    Extrae de forma limpia la matriz de datos y los nuevos índices avanzados de calidad.
    """
    datos_extraidos = []
    with open(ruta_archivo, 'r', encoding='utf-8') as f:
        contenido = f.read()
        
    soup = BeautifulSoup(contenido, 'html.parser')
    filas = soup.find_all('tr')
    
    # 1. Identificar dimensiones presentes en el reporte
    nombres_dimensiones = []
    for fila in filas:
        celdas_titulo = fila.find_all('th', class_='title-bar')
        if celdas_titulo:
            for th in celdas_titulo:
                texto = th.get_text().strip()
                if "SPC PROCESS REPORT -" in texto:
                    nombre_dim = texto.replace("SPC PROCESS REPORT -", "").strip()
                    nombres_dimensiones.append(nombre_dim)
            if nombres_dimensiones:
                break

    if not nombres_dimensiones:
        return []

    # 2. Extraer nombres de herramienta e instrumento desde la primera fila de datos real
    herramienta_por_dim = {}
    instrumento_por_dim = {}
    
    for fila in filas:
        celdas = fila.find_all('td')
        # Buscamos filas de datos que contengan una marca de tiempo e información completa
        if len(celdas) >= (len(nombres_dimensiones) * 16) and celdas[0].get_text().strip() != "":
            for idx, dim in enumerate(nombres_dimensiones):
                base_data_idx = idx * 17  # Rejilla de datos real espaciada por 16 columnas + 1 separadora
                herramienta_por_dim[dim] = celdas[base_data_idx + 2].get_text().strip()
                instrumento_por_dim[dim] = celdas[base_data_idx + 3].get_text().strip()
            break

    # 3. Ubicar filas del bloque estadístico resumen (Bloque inferior de control)
    fila_dato, fila_orden, fila_articulo, fila_maskin, fila_media_std = None, None, None, None, None
    for fila in filas:
        celdas = fila.find_all('td')
        if not celdas:
            continue
        texto_clave = celdas[0].get_text().strip()
        if "Dato" in texto_clave: fila_dato = celdas
        elif "Ordrenummer" in texto_clave: fila_orden = celdas
        elif "Artikkelnummer" in texto_clave: fila_articulo = celdas
        elif "Maskin" in texto_clave: fila_maskin = celdas
        elif "Prosess-Snitt" in texto_clave: fila_media_std = celdas

    if not (fila_dato and fila_orden and fila_articulo and fila_maskin and fila_media_std):
        return []

    num_dimensiones = len(nombres_dimensiones)
    for i in range(num_dimensiones):
        # CORRECCIÓN SÉNIOR: Cada dimensión añade 5 celdas y una celda 'separator-col' a partir de la segunda (Paso exacto = i * 6)
        base_idx = i * 6  
        try:
            nombre_dim = nombres_dimensiones[i]
            fecha = fila_dato[base_idx + 1].get_text().strip()
            orden = fila_orden[base_idx + 1].get_text().strip()
            componente = fila_articulo[base_idx + 1].get_text().strip()
            maquina = fila_maskin[base_idx + 1].get_text().strip()
            
            # Mapeo estricto del nuevo formato analítico cruzado de script.js
            cp_raw = fila_dato[base_idx + 3].get_text().strip().replace(',', '.')
            cpk_raw = fila_orden[base_idx + 3].get_text().strip().replace(',', '.')
            pp_raw = fila_articulo[base_idx + 3].get_text().strip().replace(',', '.')
            ppk_raw = fila_maskin[base_idx + 3].get_text().strip().replace(',', '.')
            media_raw = fila_media_std[base_idx + 1].get_text().strip().replace(',', '.')
            std_dev_raw = fila_media_std[base_idx + 3].get_text().strip().replace(',', '.')

            # Conversiones numéricas seguras tolerantes a valores nulos de simulación (N/A)
            cp = float(cp_raw) if cp_raw not in ["-", "N/A"] else None
            cpk = float(cpk_raw) if cpk_raw not in ["-", "N/A"] else None
            pp = float(pp_raw) if pp_raw not in ["-", "N/A"] else None
            ppk = float(ppk_raw) if ppk_raw not in ["-", "N/A"] else None
            media = float(media_raw) if media_raw not in ["-", "N/A"] else None
            std_dev = float(std_dev_raw) if std_dev_raw not in ["-", "N/A"] else None

            datos_extraidos.append({
                "Dato": fecha,
                "Ordrenummer": orden,
                "Artikkelnummer": componente,
                "Maskin": maquina,
                "Dimensjon": nombre_dim,
                "Verktøy": herramienta_por_dim.get(nombre_dim, "-"),
                "Måleinstrument": instrumento_por_dim.get(nombre_dim, "-"),
                "Cp": cp,
                "Cpk": cpk,
                "Pp": pp,
                "Ppk": ppk,
                "Prosess-Snitt (μ)": media,
                "Standardavvik (s)": std_dev,
                "Kilde_Fil": os.path.basename(ruta_archivo)
            })
        except Exception as e:
            print(f"[!] Feil under parsing av dimensjon {i} i filen {os.path.basename(ruta_archivo)}: {str(e)}")
            continue
    return datos_extraidos

def diseñar_interfaz_dashboard(worksheet, titulo_modulo):
    """Estilo corporativo de planta unificado: Cabecera mítica oscura, rastro DEFA rød y rejillas claras."""
    max_col = worksheet.max_column
    
    worksheet.row_dimensions[1].height = 38
    worksheet.row_dimensions[2].height = 4   
    
    fill_banner = PatternFill(start_color="0F172A", end_color="0F172A", fill_type="solid") 
    fill_accent_red = PatternFill(start_color="B91C1C", end_color="B91C1C", fill_type="solid") 
    font_banner = Font(name="Segoe UI", size=14, bold=True, color="FFFFFF")
    
    worksheet.merge_cells(start_row=1, start_column=1, end_row=1, end_column=max_col)
    
    for col in range(1, max_col + 1):
        worksheet.cell(row=1, column=col).fill = fill_banner
        worksheet.cell(row=2, column=col).fill = fill_accent_red
        
    title_cell = worksheet.cell(row=1, column=1)
    title_cell.value = f"   📊   {titulo_modulo.upper()}"
    title_cell.font = font_banner
    title_cell.alignment = Alignment(horizontal="left", vertical="center")

    fill_header = PatternFill(start_color="1E293B", end_color="1E293B", fill_type="solid") 
    font_header = Font(name="Segoe UI", size=11, bold=True, color="FFFFFF")
    font_data = Font(name="Segoe UI", size=11, color="333333")
    
    border_subtle = Border(
        left=Side(style='thin', color='F1F5F9'),
        right=Side(style='thin', color='F1F5F9'),
        top=Side(style='thin', color='E2E8F0'),
        bottom=Side(style='thin', color='CBD5E1')
    )
    
    worksheet.row_dimensions[3].height = 26
    for cell in worksheet[3]:
        cell.fill = fill_header
        cell.font = font_header
        cell.alignment = Alignment(horizontal="center", vertical="center", wrap_text=False)
        cell.border = border_subtle

    fill_zebra = PatternFill(start_color="F8FAFC", end_color="F8FAFC", fill_type="solid")
    
    for row in range(4, worksheet.max_row + 1):
        worksheet.row_dimensions[row].height = 22
        is_even = (row % 2 == 0)
        
        for col in range(1, max_col + 1):
            cell = worksheet.cell(row=row, column=col)
            cell.font = font_data
            cell.border = border_subtle
            if is_even:
                cell.fill = fill_zebra
                
            if isinstance(cell.value, (int, float)):
                cell.alignment = Alignment(horizontal="right", vertical="center")
            else:
                cell.alignment = Alignment(horizontal="center", vertical="center")

def autoajustar_columnas(worksheet):
    """Calcula dinámicamente el ancho de las columnas para evitar recortes de texto o errores '###'."""
    for col in worksheet.columns:
        max_len = 0
        col_letter = col[0].column_letter
        for cell in col[2:]: 
            val_str = str(cell.value or '')
            if len(val_str) > max_len:
                max_len = len(val_str)
        worksheet.column_dimensions[col_letter].width = max(max_len + 7, 18)

def consolidar_reportes_planta():
    print("[+] Kjører statistisk analyse- og designmotor for SPC...")
    patron = os.path.join(DIRECTORIO_INFORMES, "*.xls")
    archivos = glob.glob(patron)
    
    if not archivos:
        print(f"[-] Fant ingen individuelle .xls-rapporter i mappen: {DIRECTORIO_INFORMES}")
        return

    registros = []
    for ruta in archivos:
        if ARCHIVO_MAESTRO in ruta: continue
        registros.extend(extraer_kpis_de_html_xls(ruta))
        
    if not registros:
        print("[-] Kunne ikke hente ut gyldige data matriser.")
        return

    df = pd.DataFrame(registros)
    df.sort_values(by=["Dato", "Ordrenummer"], ascending=[False, True], inplace=True)

    # RE-INGENIERÍA DEL MOTOR DE DIAGNÓSTICO INDUSTRIAL CRUZADO (LÓGICA AVANZADA SÉNIOR)
    def diagnosticar_proceso(row):
        cp, cpk, pp, ppk = row['Cp'], row['Cpk'], row['Pp'], row['Ppk']
        if pd.isna(cp) or pd.isna(cpk) or pd.isna(pp) or pd.isna(ppk): 
            return "Utilstrekkelig datagrunnlag"
        
        if cp >= 1.33 and cpk >= 1.33 and ppk >= 1.33:
            return "Optimal, stabil og kapabel prosess"
        elif cp >= 1.33 and cpk < 1.33:
            return "Senterforandring (Kreve verktøyjustering)"
        elif cp < 1.33:
            return "Høy iboende variasjon (Maskinslitasje / Ustabilitet)"
        elif cp >= 1.33 and cpk >= 1.33 and ppk < 1.33:
            return "Tidsavhengig drift detektert (Temperatur eller slitasje over tid)"
        return "Prosess krever umiddelbar revisjon"
        
    df["Prosessdiagnose"] = df.apply(diagnosticar_proceso, axis=1)

    # CAPA 1: BENCHMARKING DE MÁQUINAS (Incoporando Ppk Promedio de Planta)
    df_maquinas = df.groupby("Maskin").agg(
        Gjennomsnittlig_Cpk=("Cpk", "mean"),
        Gjennomsnittlig_Ppk=("Ppk", "mean"),
        Gjennomsnittlig_variasjon_s=("Standardavvik (s)", "mean"),
        Kontrollerte_serier=("Ordrenummer", "count")
    ).reset_index().sort_values(by="Gjennomsnittlig_Ppk", ascending=False)

    # CAPA 2: DISTRIBUCIÓN ESTADÍSTICA DE RENDIMIENTO DE PLANTA (Evaluado sobre Ppk Real)
    total_validos = df["Ppk"].dropna().count()
    pct_excelente = (df["Ppk"] > 1.67).sum() / total_validos if total_validos > 0 else 0
    pct_aceptable = ((df["Ppk"] >= 1.33) & (df["Ppk"] <= 1.67)).sum() / total_validos if total_validos > 0 else 0
    pct_incapaz = (df["Ppk"] < 1.33).sum() / total_validos if total_validos > 0 else 0

    df_distribucion = pd.DataFrame({
        "Prosesskapasitetsnivå (Langtid-Ppk)": [
            "Utmerket (Ppk > 1.67)", 
            "Akseptabel (1.33 <= Ppk <= 1.67)", 
            "Ukapabel (Ppk < 1.33)"
        ],
        "Distribusjon (%)": [pct_excelente, pct_aceptable, pct_incapaz]
    })

    df["Es_Incapaz"] = df["Ppk"].apply(lambda x: 1 if x < 1.33 else 0)
    df_pareto = df.groupby(["Artikkelnummer", "Dimensjon"]).agg(
        Totalt_antall_serier=("Ordrenummer", "count"),
        Ukapable_serier=("Es_Incapaz", "sum")
    ).reset_index()
    df_pareto["Risiko (%)"] = df_pareto["Ukapable_serier"] / df_pareto["Totalt_antall_serier"]
    df_pareto = df_pareto.sort_values(by="Risiko (%)", ascending=False)

    # CAPA 3: DERIVA TEMPORAL Y EVOLUCIÓN HISTÓRICA DEL PROCESO
    df_deriva = df.groupby(["Verktøy", "Dato"]).agg(
        Snittutvikling_μ=("Prosess-Snitt (μ)", "mean"),
        Minimum_Cpk=("Cpk", "min"),
        Minimum_Ppk=("Ppk", "min"),
        Overvåkede_serier=("Ordrenummer", "count")
    ).reset_index().sort_values(by=["Verktøy", "Dato"])

    # NOMENCLATURA INDUSTRIAL DE LAS PESTAÑAS DEL CUADRO DE MANDO
    N_P1 = "1. Generell sporbarhet"
    N_P2 = "2. Maskinytelse"
    N_P3 = "3. Prosesskapasitet"
    N_P4 = "4. Risikopareto"
    N_P5 = "5. Verktøyslitasje"

    # ====================================================
    # MOTOR DE ESCRITURA Y FORMATEO ABIERTO (OPENPYXL)
    # ====================================================
    with pd.ExcelWriter(ARCHIVO_MAESTRO, engine='openpyxl') as writer:
        df.drop(columns=["Es_Incapaz"]).to_excel(writer, sheet_name=N_P1, index=False, startrow=2)
        df_maquinas.to_excel(writer, sheet_name=N_P2, index=False, startrow=2)
        df_distribucion.to_excel(writer, sheet_name=N_P3, index=False, startrow=2)
        df_pareto.to_excel(writer, sheet_name=N_P4, index=False, startrow=2)
        df_deriva.to_excel(writer, sheet_name=N_P5, index=False, startrow=2)

        workbook = writer.book
        
        # Paleta de Alertas Suaves (Muted Industrial) para evitar sobrecarga cognitiva en gerencia
        f_red = Font(name="Segoe UI", size=11, bold=True, color="C5221F")
        fill_red = PatternFill(start_color="FCE8E6", end_color="FCE8E6", fill_type="solid")
        f_green = Font(name="Segoe UI", size=11, bold=True, color="137333")
        fill_green = PatternFill(start_color="E6F4EA", end_color="E6F4EA", fill_type="solid")

        # --- FORMATERING FANE 1 (Trazabilidad e Índices de Control Cruzados) ---
        ws1 = workbook[N_P1]
        diseñar_interfaz_dashboard(ws1, "Prosessporbarhet og fullstendig kapasitet (Cp/Cpk og Pp/Ppk)")
        for r in range(4, ws1.max_row + 1):
            ws1.cell(row=r, column=8).number_format = '0.00'   # Cp
            ws1.cell(row=r, column=9).number_format = '0.00'   # Cpk
            ws1.cell(row=r, column=10).number_format = '0.00'  # Pp
            
            cell_ppk = ws1.cell(row=r, column=11)              # Ppk Real de Planta
            cell_ppk.number_format = '0.00'
            ws1.cell(row=r, column=12).number_format = '0.0000' # Prosess-Snitt (μ)
            ws1.cell(row=r, column=13).number_format = '0.0000' # Standardavvik (s)
            
            if cell_ppk.value is not None:
                try:
                    val = float(cell_ppk.value)
                    if val >= 1.33: cell_ppk.fill, cell_ppk.font = fill_green, f_green
                    else: cell_ppk.fill, cell_ppk.font = fill_red, f_red
                except ValueError:
                    pass

            cell_diag = ws1.cell(row=r, column=14) # Columna de Diagnóstico predictivo
            if "Senterforandring" in str(cell_diag.value) or "variasjon" in str(cell_diag.value) or "drift" in str(cell_diag.value):
                cell_diag.font = f_red
                cell_diag.fill = fill_red
            elif "Optimal" in str(cell_diag.value):
                cell_diag.font = f_green
                cell_diag.fill = fill_green

        # --- FORMATERING FANE 2 (Rendimiento por Máquina) ---
        ws2 = workbook[N_P2]
        diseñar_interfaz_dashboard(ws2, "Benchmarking og kapasitet per aktiv maskin")
        for r in range(4, ws2.max_row + 1):
            ws2.cell(row=r, column=2).number_format = '0.00'   # Cpk snitt
            ws2.cell(row=r, column=3).number_format = '0.00'   # Ppk snitt
            ws2.cell(row=r, column=4).number_format = '0.0000' # s snitt
            
            cell_ppk_m = ws2.cell(row=r, column=3)
            if cell_ppk_m.value is not None:
                try:
                    val = float(cell_ppk_m.value)
                    if val >= 1.33: cell_ppk_m.fill, cell_ppk_m.font = fill_green, f_green
                    else: cell_ppk_m.fill, cell_ppk_m.font = fill_red, f_red
                except ValueError:
                    pass

        # --- FORMATERING FANE 3 (Distribución Operativa de Planta) ---
        ws3 = workbook[N_P3]
        diseñar_interfaz_dashboard(ws3, "Operativ distribusjonsindeks for fabrikken")
        for r in range(4, ws3.max_row + 1):
            cell_pct = ws3.cell(row=r, column=2)
            cell_pct.number_format = '0.0%'  
            
            label_nivel = str(ws3.cell(row=r, column=1).value)
            if "Utmerket" in label_nivel: cell_pct.fill, cell_pct.font = fill_green, f_green
            elif "Ukapabel" in label_nivel: cell_pct.fill, cell_pct.font = fill_red, f_red

        # --- FORMATERING FANE 4 (Pareto de Riesgo y Artículos) ---
        ws4 = workbook[N_P4]
        diseñar_interfaz_dashboard(ws4, "Topp problemer - Artikler med risiko")
        for r in range(4, ws4.max_row + 1):
            cell_risk = ws4.cell(row=r, column=5)
            cell_risk.number_format = '0.0%' 
            if cell_risk.value and float(cell_risk.value) > 0:
                cell_risk.fill, cell_risk.font = fill_red, f_red

        # --- FORMATERING FANE 5 (Desgaste de Herramientas y Tendencias) ---
        ws5 = workbook[N_P5]
        diseñar_interfaz_dashboard(ws5, "Driftstrender og tidsmessig verktøyslitasje")
        for r in range(4, ws5.max_row + 1):
            ws5.cell(row=r, column=3).number_format = '0.0000' # μ snitt
            ws5.cell(row=r, column=4).number_format = '0.00'   # Cpk min
            ws5.cell(row=r, column=5).number_format = '0.00'   # Ppk min

        # Ajuste adaptativo final de anchos en todo el libro Excel
        for ws in workbook.worksheets:
            autoajustar_columnas(ws)
            
    print(f"[📊] PREMIUM RAPPORT GENERERT: '{ARCHIVO_MAESTRO}'")

if __name__ == "__main__":
    consolidar_reportes_planta()