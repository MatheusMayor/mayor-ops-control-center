import { z } from "zod";

export const loginSchema = z.object({
  email: z.email({ error: "Informe um e-mail válido." }).max(254),
  password: z.string().min(1, { error: "Informe a senha." }).max(200),
});

export const mfaCodeSchema = z.object({
  code: z.string().regex(/^\d{6}$/, { error: "O código tem 6 dígitos." }),
});
