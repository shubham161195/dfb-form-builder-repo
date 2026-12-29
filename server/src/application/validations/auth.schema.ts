import { z } from 'zod';

export const loginSchema = z.object({
  body: z.object({
    email: z
      .string({
        message: 'Email is required',
      })
      .email({ message: 'Invalid email format' })
      .transform((val) => val.toLowerCase().trim()),
    password: z
      .string({
        message: 'Password is required',
      })
      .min(1, 'Password is required'),
  }),
});

export const refreshTokenSchema = z.object({
  body: z.object({
    refresh_token: z
      .string({
        message: 'Refresh token is required',
      })
      .min(1, 'Refresh token cannot be empty'),
  }),
});

export const verifyTokenSchema = z.object({
  body: z.object({
    token: z
      .string({
        message: 'Token is required',
      })
      .min(1, 'Token cannot be empty'),
  }),
});

export const logoutSchema = z.object({
  body: z.object({
    refresh_token: z.string().optional(),
  }),
});

export const changePasswordSchema = z.object({
  body: z
    .object({
      current_password: z
        .string({
          message: 'Current password is required',
        })
        .min(1, 'Current password is required'),
      new_password: z
        .string({
          message: 'New password is required',
        })
        .min(8, 'New password must be at least 8 characters')
        .regex(
          /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
          'New password must contain at least one uppercase letter, one lowercase letter, and one number'
        ),
      confirm_password: z.string({
        message: 'Confirm password is required',
      }),
    })
    .refine((data) => data.new_password === data.confirm_password, {
      message: 'Passwords do not match',
      path: ['confirm_password'],
    }),
});
