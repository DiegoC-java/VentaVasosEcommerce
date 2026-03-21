import { z } from 'zod';

const DANGEROUS_PATTERNS = /<script|javascript:|on\w+\s*=|data:|vbscript:/i;

const safeString = (minLength: number = 1, maxLength: number = 255) =>
  z.string()
    .min(minLength, `Mínimo ${minLength} caracteres`)
    .max(maxLength, `Máximo ${maxLength} caracteres`)
    .refine(
      (val) => !DANGEROUS_PATTERNS.test(val),
      'Caracteres no permitidos detectados'
    );

export const RegisterSchema = z.object({
  email: z.string()
    .email('Email inválido')
    .max(254, 'Email muy largo')
    .transform((val) => val.toLowerCase().trim()),
  nombre: safeString(3, 100)
    .transform((val) => val.trim()),
  password: z.string()
    .min(8, 'Contraseña mínimo 8 caracteres')
    .max(128, 'Contraseña muy larga')
    .regex(/[A-Z]/, 'Debe contener al menos una mayúscula')
    .regex(/[a-z]/, 'Debe contener al menos una minúscula')
    .regex(/[0-9]/, 'Debe contener al menos un número'),
  passwordConfirm: z.string(),
}).refine(
  (data) => data.password === data.passwordConfirm,
  {
    message: 'Las contraseñas no coinciden',
    path: ['passwordConfirm'],
  }
);

export const LoginSchema = z.object({
  email: z.string()
    .email('Email inválido')
    .transform((val) => val.toLowerCase().trim()),
  password: z.string().min(1, 'Contraseña requerida'),
});

export const AddressSchema = z.object({
  address: safeString(10, 500)
    .transform((val) => val.trim()),
  city: safeString(2, 100)
    .transform((val) => val.trim())
    .optional(),
  region: safeString(2, 100)
    .transform((val) => val.trim())
    .optional(),
  notes: z.string()
    .max(500, 'Notas muy largas')
    .transform((val) => val.trim())
    .optional(),
});

export const CheckoutSchema = z.object({
  deliveryAddress: safeString(10, 500)
    .transform((val) => val.trim()),
  deliveryNotes: z.string()
    .max(500, 'Notas muy largas')
    .refine(
      (val) => !DANGEROUS_PATTERNS.test(val),
      'Caracteres no permitidos detectados'
    )
    .transform((val) => val.trim())
    .optional(),
  latitude: z.number().min(-90).max(90).optional(),
  longitude: z.number().min(-180).max(180).optional(),
});

export const ProductReviewSchema = z.object({
  rating: z.number().int().min(1, 'Mínimo 1 estrella').max(5, 'Máximo 5 estrellas'),
  comment: z.string()
    .max(1000, 'Comentario muy largo')
    .refine(
      (val) => !DANGEROUS_PATTERNS.test(val),
      'Caracteres no permitidos detectados'
    )
    .transform((val) => val.trim())
    .optional(),
});

export const ContactSchema = z.object({
  name: safeString(2, 100),
  email: z.string().email('Email inválido'),
  phone: z.string()
    .regex(/^[+]?[\d\s\-()]{7,20}$/, 'Teléfono inválido')
    .optional(),
  message: safeString(10, 2000),
});

export type RegisterInput = z.infer<typeof RegisterSchema>;
export type LoginInput = z.infer<typeof LoginSchema>;
export type AddressInput = z.infer<typeof AddressSchema>;
export type CheckoutInput = z.infer<typeof CheckoutSchema>;
export type ProductReviewInput = z.infer<typeof ProductReviewSchema>;
export type ContactInput = z.infer<typeof ContactSchema>;
