// All input validators — reused across controllers
export const validateRegister = ({ name, email, phone, password }) => {
  if (!name?.trim() || name.trim().length < 2) return 'Name must be at least 2 characters.'
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  if (!phone || !/^[6-9]\d{9}$/.test(phone)) return 'Enter a valid 10-digit Indian mobile number.'
  if (!password || password.length < 8) return 'Password must be at least 8 characters.'
  return null
}

export const validateLogin = ({ email, password }) => {
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email address.'
  if (!password) return 'Password is required.'
  return null
}

export const validatePgCreate = ({ name, genderType, ownerContact, address, description }) => {
  if (!name?.trim() || name.trim().length < 3) return 'PG name must be at least 3 characters.'
  if (name.trim().length > 120) return 'PG name must be 120 characters or fewer.'
  if (!['BOYS', 'GIRLS', 'BOTH'].includes(genderType)) return 'Gender type must be BOYS, GIRLS, or BOTH.'
  if (!ownerContact || !/^[6-9]\d{9}$/.test(ownerContact)) return 'Enter a valid 10-digit contact number.'
  if (address && address.trim().length > 300) return 'Address must be 300 characters or fewer.'
  if (description && description.trim().length > 2000) return 'Description must be 2000 characters or fewer.'
  return null
}

export const validateInquiry = ({ studentName, studentPhone, studentEmail, message }) => {
  if (!studentName?.trim() || studentName.trim().length < 2) return 'Please enter your name.'
  if (!studentPhone || !/^[6-9]\d{9}$/.test(studentPhone)) return 'Enter a valid 10-digit mobile number.'
  if (!studentEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(studentEmail)) return 'Enter a valid email address.'
  if (!message?.trim() || message.trim().length < 5) return 'Please enter a message (at least 5 characters).'
  return null
}

export const validateTenant = ({ name, pgId, rentAmount, dueDateDay, moveInDate }) => {
  if (!name?.trim() || name.trim().length < 2) return 'Tenant name must be at least 2 characters.'
  if (!pgId?.trim()) return 'Please select a PG for this tenant.'
  if (!rentAmount || rentAmount < 100 || rentAmount > 100000) return 'Rent must be between ₹100 and ₹1,00,000.'
  if (!dueDateDay || dueDateDay < 1 || dueDateDay > 28) return 'Due date must be between 1 and 28.'
  if (!moveInDate || isNaN(new Date(moveInDate))) return 'Enter a valid move-in date.'
  return null
}


export const validateNote = ({ body }) => {
  if (!body?.trim()) return 'Note cannot be empty.'
  if (body.length > 5000) return 'Note is too long (max 5000 chars).'
  return null
}
