import { ValidateIf } from 'class-validator';

export const optional = () => ValidateIf((_, value) => value !== undefined);
