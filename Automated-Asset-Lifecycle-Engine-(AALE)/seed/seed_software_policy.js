// Seeds the Software Policy table with sample entries.
// Run in Scripts - Background, scope: Automated Asset Lifecycle Engine.
// Safe to re-run: it skips any software name that already exists.
(function () {
  var entries = [
    { name: 'Internet Explorer', policy: 'blocked', notes: 'Retired browser, security risk' },
    { name: 'RollUpFix', policy: 'ignored', notes: 'Windows update package' },
    { name: 'Windows 11 Pro', policy: 'ignored', notes: 'Operating system' },
    { name: 'Microsoft Windows Application Compat', policy: 'ignored', notes: 'Windows component' },
    { name: 'Microsoft Edge WebView2', policy: 'ignored', notes: 'Windows component' },
    { name: 'Microsoft Edge', policy: 'approved', notes: 'Standard browser' },
    { name: 'Microsoft OneDrive', policy: 'approved', notes: 'Standard file sync' },
    { name: 'Oracle VirtualBox Guest Additions', policy: 'approved', notes: 'Lab VM tooling' },
    { name: 'Photos', policy: 'approved', notes: 'Windows app' },
    { name: 'Copilot', policy: 'approved', notes: 'Windows app' }
  ];

  var table = 'x_1839598_automa_0_software_policy';
  var created = 0, skipped = 0;

  entries.forEach(function (e) {
    var gr = new GlideRecord(table);
    gr.addQuery('software_name', e.name);
    gr.setLimit(1);
    gr.query();
    if (gr.next()) { skipped++; return; }
    gr.initialize();
    gr.setValue('software_name', e.name);
    gr.setValue('policy', e.policy);
    gr.setValue('notes', e.notes);
    gr.insert();
    created++;
  });

  gs.info('AALE software policy seed: created ' + created + ', skipped ' + skipped);
})();
