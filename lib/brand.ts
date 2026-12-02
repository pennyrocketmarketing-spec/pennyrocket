export const BRAND = {
  sales: process.env.NEXT_PUBLIC_SALES_NUMBER || "0800 188 2140",
  support: process.env.NEXT_PUBLIC_SUPPORT_NUMBER || "0333 016 8800",
  demo: process.env.NEXT_PUBLIC_DEMO_NUMBER || "0808 168 2140",
  email: "hello@pennyrocket.co.uk",
  privacyEmail: "privacy@pennyrocket.co.uk",
};

export function telHref(number: string) {
  return `tel:${number.replace(/\s/g, "")}`;
}
