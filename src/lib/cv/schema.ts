import { z } from "zod";

export const MAX_STRING_LENGTH = 3000;
export const MAX_FIELD_LENGTH = 300;
export const MAX_TITLE_LENGTH = 120;

export const PrivacyFieldSchema = z.object({
  id: z.string().min(1),
  value: z.string().max(MAX_STRING_LENGTH),
  isPrivate: z.boolean(),
});

export type PrivacyField = z.infer<typeof PrivacyFieldSchema>;
export type PrivacyUpdate = boolean | ((currentValue: boolean) => boolean);

export const PersonalInfoSchema = z.object({
  fullName: PrivacyFieldSchema.refine((f) => f.value.trim().length > 0, {
    message: "Full name is required",
  }),
  email: PrivacyFieldSchema,
  phone: PrivacyFieldSchema,
  city: PrivacyFieldSchema,
  country: PrivacyFieldSchema,
  links: z.array(PrivacyFieldSchema),
  summary: PrivacyFieldSchema,
});

export type PersonalInfo = z.infer<typeof PersonalInfoSchema>;

export const SectionTypeSchema = z.enum([
  "work_experience",
  "education",
  "skills",
  "awards",
  "custom",
]);

export type SectionType = z.infer<typeof SectionTypeSchema>;

export const CvEntrySchema = z.object({
  id: z.string().min(1),
  title: PrivacyFieldSchema,
  organization: PrivacyFieldSchema.optional(),
  location: PrivacyFieldSchema.optional(),
  startDate: PrivacyFieldSchema.optional(),
  endDate: PrivacyFieldSchema.optional(),
  description: PrivacyFieldSchema.optional(),
});

export type CvEntry = z.infer<typeof CvEntrySchema>;

export const CvSectionSchema = z.object({
  id: z.string().min(1),
  type: SectionTypeSchema,
  title: z.string().min(1).max(MAX_TITLE_LENGTH),
  isPrivate: z.boolean(),
  entries: z.array(CvEntrySchema),
});

export type CvSection = z.infer<typeof CvSectionSchema>;

export const ProfileSchema = z.object({
  schemaVersion: z.literal("1.0.0"),
  personalInfo: PersonalInfoSchema,
  sections: z.array(CvSectionSchema),
  updatedAt: z.number(),
});

export type Profile = z.infer<typeof ProfileSchema>;

// Helper for validating partial / draft state where full name might be empty in the form
export function isFullNameValid(fullNameField: PrivacyField): boolean {
  return fullNameField.value.trim().length > 0;
}
