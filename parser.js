
import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/+esm";

pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs";


export async function parsePdfToArray(file, yTolerance = 3) {//function for making pdf to array
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const allRows = [];

  for (let pageNum = 1; pageNum <= pdf.numPages; pageNum++) {//looping entire pdf
    const page = await pdf.getPage(pageNum);
    const { items } = await page.getTextContent();

    const tokens = items
      .filter((item) => "str" in item && item.str.trim().length > 0)//filter out non-empty token
      .map((item) => ({
        text: item.str.trim(),
        x: item.transform[4],
        y: item.transform[5],//there is transform array for each string in pdf , t[4] is x-co and t[5] is y-co
      }));

    
    tokens.sort((a, b) => b.y - a.y);//sorting according to height,higher y , top the space
                                      //descending
    
    const pageRows = [];
    for (const token of tokens) {
      const lastRow = pageRows[pageRows.length - 1];
      if (lastRow && Math.abs(lastRow.y - token.y) <= yTolerance) {//if diffrence in coordinates is <3 px , group them in same line
        lastRow.cells.push(token);
      } else {
        pageRows.push({ y: token.y, cells: [token] });
      }
    }

    for (const row of pageRows) {
      row.cells.sort((a, b) => a.x - b.x);//for same rows, sort strings in ascending order of x coordinates
      allRows.push(row.cells.map((cell) => cell.text));
    }
  }

  return allRows;
}

document.getElementById("file1").addEventListener("change", async (event) => {
  const file = event.target.files[0];
  if (!file) return;

  const rows = await parsePdfToArray(file);
  console.log(rows);
});