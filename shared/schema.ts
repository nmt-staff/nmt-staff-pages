import { z } from "zod";

// Staff member schema (public fields returned by NMT Staff API)
export const staffMemberSchema = z.object({
  id: z.string().optional(),
  endpoint: z.string(),
  name: z.record(z.string()),
  nicknames: z.array(z.string()),
  age: z.number().optional(),
  birthDate: z.string().optional(),
  country: z.string(),
  languages: z.array(z.string()),
  post: z.string(),
  description: z.record(z.string()),
  contacts: z.object({
    email: z.string().optional(),
    telegram_channel: z.string().optional(),
    github: z.string().optional(),
    x: z.string().optional(),
    vare: z.string().optional(),
  }),
  projects: z.array(z.string()),
  colors: z
    .object({
      color1: z.string(),
      color2: z.string(),
      color_main: z.string(),
    })
    .optional(),
});

export type StaffMember = z.infer<typeof staffMemberSchema>;

// Project schema
export const projectSchema = z.object({
  endpoint: z.string(),
  name: z.string(),
  tags: z.array(z.string()),
  description: z.record(z.string()),
  developers: z.array(z.string()),
});

export type Project = z.infer<typeof projectSchema>;
