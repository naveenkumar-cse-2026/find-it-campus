import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import * as XLSX from 'xlsx';

function ensureExtension(filename: string, ext: string): string {
  return filename.toLowerCase().endsWith(ext) ? filename : `${filename}${ext}`;
}

/**
 * Exports tabular data to a formatted PDF document using jsPDF and jspdf-autotable.
 */
export function exportToPDF(
  title: string,
  columns: string[],
  rows: (string | number)[][],
  filename: string
): void {
  const doc = new jsPDF({
    orientation: columns.length > 5 ? 'landscape' : 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const generatedAt = new Date().toLocaleString();

  doc.setFontSize(16);
  doc.setTextColor(10, 25, 47);
  doc.text(title, 40, 42);

  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(`Find It Campus • Generated ${generatedAt}`, 40, 58);

  autoTable(doc, {
    startY: 74,
    head: [columns],
    body: rows,
    theme: 'striped',
    headStyles: {
      fillColor: [10, 25, 47],
      textColor: [255, 255, 255],
      fontStyle: 'bold',
      fontSize: 9,
    },
    bodyStyles: {
      fontSize: 8.5,
      textColor: [30, 41, 59],
    },
    alternateRowStyles: {
      fillColor: [248, 250, 252],
    },
    styles: {
      cellPadding: 6,
      overflow: 'linebreak',
    },
    margin: { top: 74, left: 40, right: 40, bottom: 40 },
  });

  doc.save(ensureExtension(filename, '.pdf'));
}

/**
 * Exports structured records to an Excel (.xlsx) workbook using SheetJS.
 */
export function exportToExcel(
  sheetName: string,
  data: Record<string, unknown>[],
  filename: string
): void {
  const worksheet = XLSX.utils.json_to_sheet(data);
  const workbook = XLSX.utils.book_new();
  const safeSheetName = sheetName.slice(0, 31) || 'Report';
  XLSX.utils.book_append_sheet(workbook, worksheet, safeSheetName);
  XLSX.writeFile(workbook, ensureExtension(filename, '.xlsx'));
}
