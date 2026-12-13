export const money = { type: 'numeric', precision: 12, scale: 2, transformer: { to: (amount: number) => amount, from: Number } } as const;
