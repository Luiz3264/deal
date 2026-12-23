export type Item = {
  ref: string;
  name: string;
  value: number;
  units: number;
  barcode: string;
};

export type Sale = {
  id: number;
  date: string;
  units: number;
  value: number;
};
