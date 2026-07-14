package com.hotfood.banking.service;

import com.hotfood.banking.entity.Transaction;
import com.itextpdf.kernel.pdf.PdfDocument;
import com.itextpdf.kernel.pdf.PdfWriter;
import com.itextpdf.layout.Document;
import com.itextpdf.layout.element.Cell;
import com.itextpdf.layout.element.Table;
import com.itextpdf.layout.properties.UnitValue;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.apache.poi.ss.usermodel.Row;
import org.apache.poi.ss.usermodel.Sheet;
import org.apache.poi.xssf.usermodel.XSSFWorkbook;
import org.springframework.stereotype.Service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStreamWriter;
import java.nio.charset.StandardCharsets;
import java.util.List;

@Slf4j
@Service
public class TransactionExportService {

    private static final String[] HEADERS = {
            "Txn Ref", "Date", "Account", "Type", "Protocol", "Amount", "Balance After", "Payee", "Category", "Status"
    };

    public byte[] toCsv(List<Transaction> transactions) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (OutputStreamWriter writer = new OutputStreamWriter(out, StandardCharsets.UTF_8);
             CSVPrinter printer = new CSVPrinter(writer, CSVFormat.DEFAULT.builder().setHeader(HEADERS).build())) {
            for (Transaction t : transactions) {
                printer.printRecord(t.getTxnRef(), t.getCreatedAt(), t.getAccount().getAccountNumber(),
                        t.getTxnType(), t.getProtocol(), t.getAmount(), t.getBalanceAfter(),
                        t.getPayeeName(), t.getCategory(), t.getStatus());
            }
        } catch (IOException e) {
            log.error("Failed generating CSV export", e);
            throw new RuntimeException("Failed to generate CSV export", e);
        }
        return out.toByteArray();
    }

    public byte[] toExcel(List<Transaction> transactions) {
        try (XSSFWorkbook workbook = new XSSFWorkbook(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Sheet sheet = workbook.createSheet("Transactions");
            Row header = sheet.createRow(0);
            for (int i = 0; i < HEADERS.length; i++) {
                header.createCell(i).setCellValue(HEADERS[i]);
            }
            int rowIdx = 1;
            for (Transaction t : transactions) {
                Row row = sheet.createRow(rowIdx++);
                row.createCell(0).setCellValue(t.getTxnRef());
                row.createCell(1).setCellValue(String.valueOf(t.getCreatedAt()));
                row.createCell(2).setCellValue(t.getAccount().getAccountNumber());
                row.createCell(3).setCellValue(t.getTxnType());
                row.createCell(4).setCellValue(t.getProtocol() == null ? "" : t.getProtocol());
                row.createCell(5).setCellValue(t.getAmount().doubleValue());
                row.createCell(6).setCellValue(t.getBalanceAfter().doubleValue());
                row.createCell(7).setCellValue(t.getPayeeName() == null ? "" : t.getPayeeName());
                row.createCell(8).setCellValue(t.getCategory() == null ? "" : t.getCategory());
                row.createCell(9).setCellValue(t.getStatus());
            }
            for (int i = 0; i < HEADERS.length; i++) {
                sheet.autoSizeColumn(i);
            }
            workbook.write(out);
            return out.toByteArray();
        } catch (IOException e) {
            log.error("Failed generating Excel export", e);
            throw new RuntimeException("Failed to generate Excel export", e);
        }
    }

    public byte[] toPdf(List<Transaction> transactions) {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (PdfWriter writer = new PdfWriter(out);
             PdfDocument pdfDoc = new PdfDocument(writer);
             Document document = new Document(pdfDoc)) {

            document.add(new com.itextpdf.layout.element.Paragraph("Hot Food Net Banking - Transaction Statement"));
            Table table = new Table(UnitValue.createPercentArray(HEADERS.length)).useAllAvailableWidth();
            for (String h : HEADERS) {
                table.addHeaderCell(new Cell().add(new com.itextpdf.layout.element.Paragraph(h)));
            }
            for (Transaction t : transactions) {
                table.addCell(t.getTxnRef());
                table.addCell(String.valueOf(t.getCreatedAt()));
                table.addCell(t.getAccount().getAccountNumber());
                table.addCell(t.getTxnType());
                table.addCell(t.getProtocol() == null ? "" : t.getProtocol());
                table.addCell(t.getAmount().toString());
                table.addCell(t.getBalanceAfter().toString());
                table.addCell(t.getPayeeName() == null ? "" : t.getPayeeName());
                table.addCell(t.getCategory() == null ? "" : t.getCategory());
                table.addCell(t.getStatus());
            }
            document.add(table);
        } catch (Exception e) {
            log.error("Failed generating PDF export", e);
            throw new RuntimeException("Failed to generate PDF export", e);
        }
        return out.toByteArray();
    }
}
