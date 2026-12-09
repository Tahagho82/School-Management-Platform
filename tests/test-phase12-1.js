/**
 * Phase 12.1 Automated Verification Test Suite
 * RESPONSIVE & MOBILE/TABLET UX HARDENING
 * سامانه دانا — مدیریت هوشمند مدارس
 */

const fs = require('fs');
const path = require('path');

async function runPhase12_1TestSuite() {
  console.log('================================================================');
  console.log('📱  PHASE 12.1 TEST SUITE: RESPONSIVE & MOBILE/TABLET UX HARDENING');
  console.log('    سامانه دانا — مدیریت هوشمند مدارس');
  console.log('================================================================\n');

  const results = [];
  const assert = (condition, title, details = '') => {
    if (condition) {
      console.log(`  ✅ PASS: ${title}`);
      results.push({ pass: true, title });
    } else {
      console.error(`  ❌ FAIL: ${title} ${details ? '-> ' + details : ''}`);
      results.push({ pass: false, title, details });
    }
  };

  const ROOT = path.resolve(__dirname, '..');
  const FRONTEND = path.join(ROOT, 'frontend', 'src');

  const readFile = (rel) => {
    return fs.readFileSync(path.join(FRONTEND, rel), 'utf-8');
  };

  // -------------------------------------------------------------
  // SECTION 1: Global CSS Responsive Foundation & Overflow Prevention
  // -------------------------------------------------------------
  console.log('\n--- 1. Global CSS Responsive Foundation ---');
  const globalsCss = readFile('app/globals.css');
  assert(
    globalsCss.includes('overflow-x: clip') || globalsCss.includes('overflow-x: hidden'),
    'Global CSS enforces horizontal overflow clipping on html/body'
  );
  assert(
    globalsCss.includes('max-width: 100%'),
    'Global CSS enforces max-width: 100% on html/body'
  );
  assert(
    globalsCss.includes('-webkit-overflow-scrolling: touch'),
    'Global CSS enables smooth iOS momentum scrolling'
  );
  assert(
    globalsCss.includes('.no-scrollbar'),
    'Global CSS includes .no-scrollbar utility for mobile tab strips'
  );

  // -------------------------------------------------------------
  // SECTION 2: Responsive Modal & Confirm Dialog System
  // -------------------------------------------------------------
  console.log('\n--- 2. Responsive Modal & Dialog System ---');
  const confirmDialog = readFile('components/ui/ConfirmDialog.tsx');
  assert(
    confirmDialog.includes('p-4 sm:p-6'),
    'ConfirmDialog has responsive outer padding (p-4 sm:p-6)'
  );
  assert(
    confirmDialog.includes('flex-col-reverse sm:flex-row'),
    'ConfirmDialog stacks buttons vertically on mobile (flex-col-reverse sm:flex-row)'
  );
  assert(
    confirmDialog.includes('w-full sm:w-auto'),
    'ConfirmDialog buttons stretch to full width on mobile (w-full sm:w-auto)'
  );

  const modal = readFile('components/ui/Modal.tsx');
  assert(
    modal.includes('p-2.5 sm:p-4'),
    'Modal has responsive container padding (p-2.5 sm:p-4)'
  );
  assert(
    modal.includes('px-4 sm:px-6 py-3 sm:py-4'),
    'Modal has responsive header padding'
  );
  assert(
    modal.includes('p-4 sm:p-6') && modal.includes('max-h-[85vh]'),
    'Modal content has responsive scrollable area with max-h-[85vh]'
  );

  // -------------------------------------------------------------
  // SECTION 3: Responsive Pagination System
  // -------------------------------------------------------------
  console.log('\n--- 3. Responsive Pagination System ---');
  const pagination = readFile('components/ui/Pagination.tsx');
  assert(
    pagination.includes('hidden sm:inline-flex'),
    'Pagination hides intermediate page buttons on small screens (hidden sm:inline-flex)'
  );
  assert(
    pagination.includes('صفحه') && pagination.includes('از'),
    'Pagination renders a compact mobile indicator ("صفحه X از Y")'
  );
  assert(
    pagination.includes('min-h-[38px]') && pagination.includes('min-w-[38px]'),
    'Pagination controls have accessible touch target dimensions (>= 38px)'
  );

  // -------------------------------------------------------------
  // SECTION 4: DetailDrawer & Student 360 Drawer
  // -------------------------------------------------------------
  console.log('\n--- 4. DetailDrawer & 360 Drawer ---');
  const detailDrawer = readFile('components/ui/DetailDrawer.tsx');
  assert(
    detailDrawer.includes('p-4 sm:p-6'),
    'DetailDrawer body has responsive padding (p-4 sm:p-6)'
  );
  assert(
    detailDrawer.includes('p-3.5 sm:p-4'),
    'DetailDrawer footer has responsive padding (p-3.5 sm:p-4)'
  );

  const studentDrawer = readFile('components/dashboard/Student360Drawer.tsx');
  assert(
    studentDrawer.includes('no-scrollbar'),
    'Student360Drawer tab bar supports horizontal scrolling with no-scrollbar'
  );
  assert(
    studentDrawer.includes('min-w-[500px]') && studentDrawer.includes('min-w-[640px]'),
    'Student360Drawer internal sub-tables are protected with min-w constraints'
  );

  // -------------------------------------------------------------
  // SECTION 5: Header, Navbar & Sidebar Mobile Navigation
  // -------------------------------------------------------------
  console.log('\n--- 5. Navigation & Layout Responsiveness ---');
  const navbar = readFile('components/layout/Navbar.tsx');
  assert(
    navbar.includes('truncate') && navbar.includes('max-w-[130px]'),
    'Navbar school/page title has responsive truncation on small screens'
  );
  assert(
    navbar.includes('hidden sm:block'),
    'Navbar hides non-essential user role/phone text on small mobile screens'
  );

  const sidebar = readFile('components/layout/Sidebar.tsx');
  assert(
    sidebar.includes('top-[57px] sm:top-[65px]'),
    'Sidebar mobile drawer aligns with responsive navbar height'
  );
  assert(
    sidebar.includes('h-[calc(100vh-57px)] sm:h-[calc(100vh-65px)]'),
    'Sidebar mobile drawer height accounts for responsive navbar offset'
  );

  const dashboardPage = readFile('app/dashboard/page.tsx');
  assert(
    dashboardPage.includes('p-3 sm:p-4 md:p-6'),
    'Dashboard main layout uses compact padding on mobile (p-3 sm:p-4 md:p-6)'
  );

  // -------------------------------------------------------------
  // SECTION 6: Floating Bulk Action Bar Mobile UX
  // -------------------------------------------------------------
  console.log('\n--- 6. Floating Bulk Action Bar Mobile UX ---');
  const schoolAdminView = readFile('components/dashboard/SchoolAdminView.tsx');
  assert(
    schoolAdminView.includes('left-1/2 -translate-x-1/2') &&
      schoolAdminView.includes('w-[calc(100%-2rem)] max-w-lg'),
    'Floating bulk action bar is horizontally centered with safe margins on mobile'
  );
  assert(
    schoolAdminView.includes('bottom-4 sm:bottom-6'),
    'Floating bulk action bar has responsive bottom clearance'
  );
  assert(
    schoolAdminView.includes('flex-col sm:flex-row'),
    'Floating bulk action bar buttons adaptively stack on mobile'
  );

  // -------------------------------------------------------------
  // SECTION 7: Comprehensive 100% Table Overflow Protection Audit
  // -------------------------------------------------------------
  console.log('\n--- 7. Comprehensive 100% Table Overflow Protection Audit ---');

  const filesToCheckForTables = [
    'components/dashboard/AttendanceManagementView.tsx',
    'components/dashboard/CalendarView.tsx',
    'components/dashboard/CounselorView.tsx',
    'components/dashboard/ExamManagementView.tsx',
    'components/dashboard/ParentView.tsx',
    'components/dashboard/SchoolAdminParentManagement.tsx',
    'components/dashboard/SchoolAdminView.tsx',
    'components/dashboard/SchoolManagementAnalyticsView.tsx',
    'components/dashboard/Student360Drawer.tsx',
    'components/dashboard/StudentAttendanceView.tsx',
    'components/dashboard/StudentView.tsx',
    'components/dashboard/SuperAdminView.tsx',
    'components/dashboard/TeacherManagementAnalyticsView.tsx',
    'components/dashboard/TeacherView.tsx',
    'components/dashboard/VicePrincipalView.tsx',
  ];

  let totalTablesFound = 0;
  let protectedTablesCount = 0;

  for (const fileRel of filesToCheckForTables) {
    const fullPath = path.join(FRONTEND, fileRel);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, 'utf-8');
    const lines = content.split('\n');

    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      if (line.includes('<table')) {
        totalTablesFound++;
        const hasMinW = line.includes('min-w-');
        // Check if enclosed in overflow-x-auto
        const prevChunk = lines.slice(Math.max(0, i - 45), i).join('\n');
        const hasOverflowContainer = prevChunk.includes('overflow-x-auto');

        if (hasMinW && hasOverflowContainer) {
          protectedTablesCount++;
        } else {
          console.error(`  Unprotected table at ${fileRel}:${i + 1} -> minW: ${hasMinW}, overflow: ${hasOverflowContainer}`);
        }
      }
    }
  }

  assert(
    totalTablesFound === protectedTablesCount && totalTablesFound >= 30,
    `All ${totalTablesFound} data tables across dashboard views have overflow-x-auto and min-w constraints (${protectedTablesCount}/${totalTablesFound})`
  );

  // -------------------------------------------------------------
  // SECTION 8: Calendar 7-Day Grid Responsive Wrapping
  // -------------------------------------------------------------
  console.log('\n--- 8. Calendar 7-Day Grid Responsiveness ---');
  const calendarView = readFile('components/dashboard/CalendarView.tsx');
  assert(
    calendarView.includes('overflow-x-auto') && calendarView.includes('min-w-[640px]'),
    'CalendarView 7-day grid is wrapped in horizontal scroll container with min-w-[640px]'
  );

  // -------------------------------------------------------------
  // SECTION 9: Public Pages & Login Responsiveness
  // -------------------------------------------------------------
  console.log('\n--- 9. Public Pages & Login Responsiveness ---');
  const loginPage = readFile('app/login/page.tsx');
  assert(
    loginPage.includes('p-5 sm:p-8') || loginPage.includes('p-5 sm:p-7'),
    'Login cards use responsive padding (p-5 sm:p-8)'
  );

  const heroMockup = readFile('components/public/HeroMockup.tsx');
  assert(
    heroMockup.includes('truncate') && heroMockup.includes('flex-wrap'),
    'HeroMockup contains responsive text truncation and flex-wrap badges'
  );

  // -------------------------------------------------------------
  // SECTION 10: Zero Native Dialogs & Quality Guard
  // -------------------------------------------------------------
  console.log('\n--- 10. Zero Native Dialogs & Quality Guard ---');
  let nativeConfirmFound = false;
  for (const fileRel of filesToCheckForTables) {
    const fullPath = path.join(FRONTEND, fileRel);
    if (!fs.existsSync(fullPath)) continue;
    const content = fs.readFileSync(fullPath, 'utf-8');
    if (content.includes('window.confirm(')) {
      nativeConfirmFound = true;
      console.error(`  Found native confirm in ${fileRel}`);
    }
  }
  assert(!nativeConfirmFound, 'Zero window.confirm calls detected across dashboard components');

  // -------------------------------------------------------------
  // Summary
  // -------------------------------------------------------------
  const passed = results.filter((r) => r.pass).length;
  const failed = results.filter((r) => !r.pass).length;
  const total = results.length;

  console.log('\n================================================================');
  console.log(`📊  PHASE 12.1 TEST SUMMARY: ${passed}/${total} PASSED (${failed} FAILED)`);
  console.log('================================================================');

  if (failed > 0) {
    process.exit(1);
  }
}

runPhase12_1TestSuite().catch((err) => {
  console.error('Test runner fatal error:', err);
  process.exit(1);
});
