export const studentDetailFields = [
  ['dateOfBirth', 'Date of birth'], ['community', 'Community'], ['bloodGroup', 'Blood group'],
  ['studentMobile', 'Student mobile'], ['address', 'Address'],
  ['fatherName', 'Father name'], ['fatherMobile', 'Father mobile'],
  ['motherName', 'Mother name'], ['motherMobile', 'Mother mobile'],
  ['emisNumber', 'EMIS number'], ['umisNumber', 'UMIS number'], ['admissionNumber', 'Admission number'],
]

const aliases = {
  dob: 'dateOfBirth', dateofbirth: 'dateOfBirth', community: 'community', bloodgroup: 'bloodGroup',
  studentmobile: 'studentMobile', studentmobilenumber: 'studentMobile', mobile: 'studentMobile',
  address: 'address', fathername: 'fatherName', fathermobile: 'fatherMobile', fathermobilenumber: 'fatherMobile',
  mothername: 'motherName', mothermobile: 'motherMobile', mothermobilenumber: 'motherMobile',
  emisnumber: 'emisNumber', umisnumber: 'umisNumber', admissionnumber: 'admissionNumber', admissionno: 'admissionNumber',
}

export function studentFieldsFromScan(result) {
  const fields = {}
  for (const [key, source] of [['id', 'registration_number'], ['name', 'name'], ['email', 'email'], ['course', 'course']]) {
    if (typeof result[source] === 'string' && result[source].trim()) fields[key] = result[source].trim()
  }
  if (Number.isInteger(result.year) && result.year >= 1 && result.year <= 6) fields.year = result.year
  const details = {}
  for (const item of result.details ?? []) {
    const key = aliases[String(item.label ?? '').toLowerCase().replace(/[^a-z0-9]/g, '')]
    if (key && typeof item.value === 'string' && item.value.trim()) details[key] = item.value.trim()
  }
  if (Object.keys(details).length) fields.profileDetails = details
  return fields
}
