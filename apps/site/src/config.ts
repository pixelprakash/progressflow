/**
 * Things to edit before this goes public. The email uses the reserved
 * ".example" domain on purpose, so it can't point at a real inbox by accident.
 */
export const site = {
  name: 'ProgressFlow',
  version: '0.1',
  updated: '3 November 2026',
  /** Where the teacher dashboard is hosted. */
  appUrl: 'http://localhost:4000',
  /** Students sign in here with the 6-character code their teacher gives them. */
  get studentUrl() {
    return `${this.appUrl.replace(/\/$/, '')}/student`;
  },
  contactEmail: 'pilot@progressflow.example',
  /** As credited in README.md and LICENSE. Add the funder once confirmed. No institute logo
   *  without written permission. */
  institution: 'Department of Design, IIT Hyderabad',
};
