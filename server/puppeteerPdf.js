// server/src/utils/puppeteerPdf.js
const puppeteer = require("puppeteer");

/**

Generate PDF from HTML content

@param {string} html - The HTML string to render

@returns {Buffer} - PDF buffer */ const generatePDFBuffer = async (html) => {
  const browser = await puppeteer.launch({ headless: true });
  const page = await browser.newPage();
  await page.setContent(html, { waitUntil: "networkidle0" });
  const pdfBuffer = await page.pdf({ format: "A4", printBackground: true });
  await browser.close();
  return pdfBuffer;
};

module.exports = { generatePDFBuffer };
