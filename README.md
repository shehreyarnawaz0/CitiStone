# CITI STONE - Properties & Construction Management ERP

A modern, offline-ready desktop management software built specifically for **Citi Stone Properties & Construction**.

---

## 🌟 Key Features (اہم خصوصیات)

1. **Client Management (کسٹمرز ریکارڈ)**
   - Complete client directory with Name, Father's Name, CNIC, Phone, Address, and Nominee (وارث).
   - Instant client ledger showing total bookings, payments made, and outstanding balance.

2. **Plot & Property Bookings (پلاٹس اور پراپرٹی بکنگ)**
   - Manage Residential Plots, Commercial Plots, Villas, Luxury Apartments, and Construction Projects.
   - Set Total Agreed Price, Down Payment, and Monthly Installment plan.
   - Real-time tracking of recovery percentage and remaining balance.

3. **Payment Receipt & Slip Generator (پیمنٹ سلپ اور رسید)**
   - Auto-generated sequential receipt numbers (`CSP-REC-2026-0001`).
   - Auto-converts numbers to Pakistani currency words (e.g. *Twenty Five Lakh Rupees Only*).
   - Supports Cash, Cheques, Pay Orders, and Online Bank Transfers.
   - **Dual Slip Format**: Prints both **Customer Copy** and **Office Copy** on an A4 page with a perforated cut mark.

4. **Automatic PDF Archiving (بیک اینڈ پر آٹو پی ڈی ایف سیو)**
   - Every time you print or generate a receipt, the system automatically renders and saves a high-resolution PDF on your computer (`Documents\CitiStone_Receipts\`).
   - One-click buttons to **"Open PDF"** or **"Show in Folder"**.

5. **Site & Office Expense Tracker (تعمیراتی اور دفتری اخراجات)**
   - Track Construction Material (Steel, Cement, Bricks, Sand), Labor Contractors, Machinery, Salaries, and Utilities.
   - Comprehensive Income vs Outflow margin reports.

6. **Financial Ledgers & Reports (مکمل مالیاتی رپورٹس)**
   - Total collections, future receivables, construction expenses, and project-wise recovery performance.
   - Export any table to Excel CSV.

7. **100% Offline & Secure Database (آف لائن محفوظ ڈیٹا)**
   - Works completely without internet.
   - Single-click database backup button to prevent any data loss.

---

## 🚀 How to Run the Desktop App (سافٹ ویئر چلانے کا طریقہ)

### Method 1 (Direct 1-Click Launch):
Simply double-click:
👉 **`Run_CitiStone_ERP.bat`**

### Method 2 (Terminal Command):
```bash
npx electron .
```

### Method 3 (Development Mode with Hot-Reload):
```bash
npm start
```

---

## 📂 Saved Receipts Directory (سلپ محفوظ ہونے کا فولڈر)
Generated PDFs are automatically saved in:
📁 `C:\Users\<Your_User>\Documents\CitiStone_Receipts\`

You can also customize this folder path anytime inside **Settings**.

