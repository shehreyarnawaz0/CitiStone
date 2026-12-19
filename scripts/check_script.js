const fs = require('fs');
const content = fs.readFileSync('src/components/ReceiptGenerator.jsx', 'utf8');

// Basic check: match words followed by space or operators, check common undeclared ones
console.log("File length:", content.length);
console.log("Contains effectivePreviousPaid:", content.includes("effectivePreviousPaid"));
console.log("Contains numericPreviousPaid:", content.includes("numericPreviousPaid"));
console.log("Contains numericTotalPrice:", content.includes("numericTotalPrice"));
console.log("Contains calculatedTotalAmount:", content.includes("calculatedTotalAmount"));
console.log("Contains remainingBalance:", content.includes("remainingBalance"));

