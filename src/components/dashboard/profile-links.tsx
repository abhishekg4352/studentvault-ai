"use client";

import { motion } from "framer-motion";
import { ProfileSections } from "@/components/dashboard/ProfileSections";
import type { ProfileSectionGrid } from "@/lib/profile/dashboard";

interface ProfileLinksProps {
  sections: ProfileSectionGrid;
  index?: number;
}

/**
 * Profile-driven quick links — rendered from getProfileSections() which
 * builds completely different sections per education level (school subjects
 * vs college semester vs exam prep vs placement prep). The section data
 * itself comes from the DB-backed profile.
 */
export function ProfileLinks({ sections, index = 0 }: ProfileLinksProps) {
  if (!sections || sections.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.4), ease: "easeOut" }}
    >
      <ProfileSections sections={sections} />
    </motion.div>
  );
}
