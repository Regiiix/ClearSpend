// Card & input validation utilities with profanity filter and bank prefix checks

const OFFENSIVE_TERMS = [
  'nigger',
  'nigga',
  'n1gger',
  'n!gger',
  'nıgger',
  'faggot',
  'fag',
  'retard',
  'bitch',
  'cunt',
  'fuck',
  'shit',
  'asshole',
  'whore',
  'slut',
  'bastard',
  'chink',
  'spic',
  'kike',
  'coon',
  'paki',
  'nazi',
];

/**
 * Checks if a string contains offensive, hateful, or profane language
 */
export function isOffensiveTerm(input: string): boolean {
  if (!input) return false;
  // Normalize string: convert leetspeak characters to standard letters
  const normalized = input
    .toLowerCase()
    .replace(/[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/g, (char) => {
      if (char === '1' || char === '!') return 'i';
      if (char === '0') return 'o';
      if (char === '3') return 'e';
      if (char === '4' || char === '@') return 'a';
      if (char === '5' || char === '$') return 's';
      return '';
    })
    .replace(/\s+/g, '');

  return OFFENSIVE_TERMS.some((term) => normalized.includes(term));
}

/**
 * Validates a cardholder name
 */
export function validateCardholderName(name: string): { isValid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { isValid: false, error: 'Cardholder name is required.' };
  }
  if (trimmed.length < 2) {
    return { isValid: false, error: 'Name must be at least 2 characters.' };
  }
  // Check for letters, spaces, hyphens, and apostrophes only
  const validNameRegex = /^[A-Za-z\s'-]+$/;
  if (!validNameRegex.test(trimmed)) {
    return {
      isValid: false,
      error: 'Name can only contain letters, spaces, and hyphens (no numbers or symbols).',
    };
  }
  // Check for offensive / profane language
  if (isOffensiveTerm(trimmed)) {
    return {
      isValid: false,
      error: 'Inappropriate or offensive cardholder name entered. Please use a legitimate name.',
    };
  }
  // Dummy / gibberish name checks
  const lower = trimmed.toLowerCase();
  const dummyWords = ['test', 'asdf', 'qwerty', 'fake', 'none', 'null', 'cardholder', 'sample', 'dummy', 'admin'];
  if (dummyWords.includes(lower)) {
    return {
      isValid: false,
      error: 'Please enter a legitimate, realistic cardholder name.',
    };
  }
  // Check for repeated identical characters e.g. "aaaa", "zzzz"
  if (/^([a-zA-Z])\1{3,}$/.test(lower.replace(/\s/g, ''))) {
    return {
      isValid: false,
      error: 'Name cannot consist of repeated identical letters.',
    };
  }
  return { isValid: true };
}

/**
 * Validates a 16-digit credit / debit card number
 */
export function validateCardNumber(cardNumber: string): { isValid: boolean; error?: string } {
  const digits = cardNumber.replace(/\D/g, '');
  if (!digits) {
    return { isValid: false, error: 'Card number is required.' };
  }
  if (digits.length !== 16 && digits.length !== 15) {
    return {
      isValid: false,
      error: `Card number must be exactly 16 digits (currently ${digits.length}).`,
    };
  }
  // Bank card network prefix check:
  // Must start with 4 (Visa), 5 (MasterCard), 3 (Amex), or 6 (Discover)
  const firstDigit = digits.charAt(0);
  if (['0', '1', '7', '8', '9'].includes(firstDigit)) {
    return {
      isValid: false,
      error: 'Invalid card network. Real cards start with 4 (Visa), 5 (MasterCard), 3 (Amex), or 6 (Discover).',
    };
  }
  // Repeating 4-digit block check (e.g. 1234 1234 1234 1234)
  if (/^(\d{4})\1{3}$/.test(digits)) {
    return {
      isValid: false,
      error: 'Invalid card number: repeating test patterns are not allowed.',
    };
  }
  // All identical digits check (e.g. 1111 1111 1111 1111)
  if (/^(\d)\1{14,}$/.test(digits)) {
    return {
      isValid: false,
      error: 'Please enter a realistic card number (cannot be all identical digits).',
    };
  }
  // Sequential ascending / descending check
  const sequentialPatterns = [
    '0123456789012345',
    '1234567890123456',
    '9876543210987654',
    '6543210987654321',
  ];
  if (sequentialPatterns.includes(digits)) {
    return {
      isValid: false,
      error: 'Please enter a realistic card number (cannot be sequential digits).',
    };
  }

  return { isValid: true };
}
