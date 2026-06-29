import { jsPDF } from 'jspdf'

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
]

export function generateReceipt(record, ownerName = 'Property Owner') {
  const doc = new jsPDF()

  // Colors
  const primaryColor = [99, 102, 241] // Indigo (#6366f1)
  const textColor = [30, 41, 59] // Slate 800
  const lightGray = [241, 245, 249] // Slate 100

  // 1. Draw border
  doc.setDrawColor(226, 232, 240) // Slate 200
  doc.rect(10, 10, 190, 277)

  // 2. Header
  doc.setFillColor(...primaryColor)
  doc.rect(10, 10, 190, 30, 'F')

  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(22)
  doc.text('BHOPAL PG', 20, 28)
  
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  doc.text('RENT RECEIPT', 150, 28, { align: 'right' })

  // 3. Receipt Info block
  doc.setTextColor(...textColor)
  doc.setFontSize(10)
  doc.text(`Receipt Date: ${record.paidDate ? new Date(record.paidDate).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN')}`, 20, 55)
  doc.text(`Payment Period: ${MONTHS[record.month - 1]} ${record.year}`, 20, 61)
  doc.text(`Receipt ID: ${record.id.slice(0, 8).toUpperCase()}`, 190, 55, { align: 'right' })
  doc.text(`Status: ${record.status}`, 190, 61, { align: 'right' })

  // Divider
  doc.setDrawColor(226, 232, 240)
  doc.line(20, 67, 190, 67)

  // 4. Details (Two columns: Tenant Info & Property Info)
  doc.setFont('helvetica', 'bold')
  doc.text('TENANT DETAILS', 20, 77)
  doc.text('PROPERTY DETAILS', 110, 77)

  doc.setFont('helvetica', 'normal')
  doc.text(`Name: ${record.tenant?.name || 'N/A'}`, 20, 84)
  doc.text(`Phone: ${record.tenant?.phone || 'N/A'}`, 20, 90)
  doc.text(`Room: ${record.tenant?.roomNumber || record.tenant?.roomType || 'N/A'}`, 20, 96)

  doc.text(`Issued By: ${ownerName}`, 110, 84)
  doc.text(`Property: Bhopal PG Accommodations`, 110, 90)

  // Divider
  doc.line(20, 105, 190, 105)

  // 5. Payment details table
  doc.setFillColor(...lightGray)
  doc.rect(20, 115, 170, 10, 'F')
  
  doc.setFont('helvetica', 'bold')
  doc.text('Description', 25, 121)
  doc.text('Amount (INR)', 180, 121, { align: 'right' })

  doc.setFont('helvetica', 'normal')
  // Rows
  doc.text(`Rent Due for ${MONTHS[record.month - 1]} ${record.year}`, 25, 133)
  doc.text(`₹${record.rentDue?.toLocaleString('en-IN')}`, 180, 133, { align: 'right' })

  doc.text(`Total Amount Paid`, 25, 143)
  doc.text(`₹${record.amountPaid?.toLocaleString('en-IN')}`, 180, 143, { align: 'right' })

  doc.text(`Outstanding Balance`, 25, 153)
  doc.text(`₹${record.balance?.toLocaleString('en-IN')}`, 180, 153, { align: 'right' })

  doc.line(20, 159, 190, 159)

  // Payment Method & Notes
  doc.setFont('helvetica', 'bold')
  doc.text('Payment Method:', 25, 169)
  doc.setFont('helvetica', 'normal')
  doc.text(`${record.paymentMethod || 'CASH'}`, 60, 169)

  if (record.note) {
    doc.setFont('helvetica', 'bold')
    doc.text('Notes:', 25, 177)
    doc.setFont('helvetica', 'normal')
    doc.text(`${record.note}`, 40, 177)
  }

  // Footer & Signature
  doc.line(20, 230, 190, 230)
  
  doc.setFont('helvetica', 'italic')
  doc.setFontSize(9)
  doc.text('Thank you for your payment!', 25, 240)
  doc.text('This is a computer generated receipt, no signature required.', 25, 245)

  doc.setFont('helvetica', 'bold')
  doc.text('Authorized Signatory', 180, 240, { align: 'right' })
  doc.line(140, 236, 190, 236) // Signature line

  // Save the PDF
  doc.save(`receipt-${record.tenant?.name || 'tenant'}-${MONTHS[record.month - 1]}-${record.year}.pdf`)
}

export function getWhatsAppShareLink(record, ownerName = 'Property Owner') {
  const text = `Hello ${record.tenant?.name || 'Tenant'},
This is a rent payment receipt confirmation for ${MONTHS[record.month - 1]} ${record.year}.

*Receipt Details:*
• Status: ${record.status}
• Rent Due: ₹${record.rentDue?.toLocaleString('en-IN')}
• Amount Paid: ₹${record.amountPaid?.toLocaleString('en-IN')}
• Outstanding Balance: ₹${record.balance?.toLocaleString('en-IN')}
• Payment Method: ${record.paymentMethod || 'CASH'}
${record.note ? `• Notes: ${record.note}\n` : ''}
Thank you,
${ownerName}`

  let formattedPhone = record.tenant?.phone ? record.tenant.phone.replace(/[^0-9]/g, '') : ''
  if (formattedPhone.length === 10) {
    formattedPhone = '91' + formattedPhone
  }

  return `https://wa.me/${formattedPhone}?text=${encodeURIComponent(text)}`
}
