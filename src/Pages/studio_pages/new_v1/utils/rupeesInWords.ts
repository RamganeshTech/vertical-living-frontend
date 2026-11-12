/** Amounts in words the Indian way (lakh, crore), for the quotation: 1559605 → "Fifteen Lakh Fifty Nine Thousand Six Hundred Five Rupees Only". */
const ONES = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
const TENS = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

const belowHundred = (value: number): string => (value < 20 ? ONES[value] : `${TENS[Math.floor(value / 10)]}${value % 10 ? ` ${ONES[value % 10]}` : ""}`);

const belowThousand = (value: number): string => {
  const hundreds = Math.floor(value / 100);
  const rest = value % 100;
  return [hundreds ? `${ONES[hundreds]} Hundred` : "", rest ? belowHundred(rest) : ""].filter(Boolean).join(" ");
};

const wholeNumberInWords = (value: number): string => {
  if (value === 0) return "Zero";
  const crore = Math.floor(value / 10000000);
  const lakh = Math.floor((value % 10000000) / 100000);
  const thousand = Math.floor((value % 100000) / 1000);
  const rest = value % 1000;
  return [crore ? `${crore >= 100 ? wholeNumberInWords(crore) : belowHundred(crore)} Crore` : "", lakh ? `${belowHundred(lakh)} Lakh` : "", thousand ? `${belowHundred(thousand)} Thousand` : "", rest ? belowThousand(rest) : ""].filter(Boolean).join(" ");
};

export const rupeesInWords = (amount: number): string => {
  const safeAmount = Number.isFinite(amount) && amount > 0 ? amount : 0;
  const rupees = Math.floor(safeAmount);
  const paise = Math.round((safeAmount - rupees) * 100);
  return `${wholeNumberInWords(rupees)} Rupees${paise ? ` and ${belowHundred(paise)} Paise` : ""} Only`;
};
