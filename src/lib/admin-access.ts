// The admin panel runs only on the owner's computer (`npm run admin`), which uses the same
// database as the live site. Every production build has it switched off, so the live site
// has no login page and needs no admin password. ADMIN_ONLINE="true" would turn it on.
export const adminEnabled = () => process.env.NODE_ENV !== "production" || process.env.ADMIN_ONLINE === "true";
