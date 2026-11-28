/**
 * Freelance team portfolio backend.
 * Paste this file into a standalone Google Apps Script project.
 */
const PORTFOLIO = {
  title: 'Engineering Collective',
  contactEmail: 'mtotarekomran12@gmail.com',
  restrictRespondersByScript: true,
  categories: ['Mobile', 'Web', 'ERP / SaaS', 'AI / Automation', 'Cloud / DevOps', 'Other'],
  team: [
    { email: 'replace-with-team-member-1@example.com', displayName: 'Team member 1' },
    { email: 'replace-with-team-member-2@example.com', displayName: 'Team member 2' },
    { email: 'replace-with-team-member-3@example.com', displayName: 'Team member 3' },
    { email: 'replace-with-team-member-4@example.com', displayName: 'Team member 4' }
  ]
};

const PROJECT_HEADERS = [
  'Project ID', 'Owner', 'Title', 'Description', 'Category', 'Tech Stack',
  'Contribution', 'Image URLs (JSON)', 'GitHub URL', 'Demo / Download URL',
  'Extra Link Label', 'Extra Link URL', 'Published', 'Updated At'
];
const FORM_TITLES = {
  title: 'Project title', description: 'Project description',
  category: 'Category', stack: 'Tech stack', contribution: 'Your contribution',
  images: 'Project images', github: 'GitHub URL', demo: 'Demo or download URL',
  extraLabel: 'Extra link label', extraUrl: 'Extra link URL'
};
const PROPERTY_KEYS = { spreadsheet: 'PORTFOLIO_SPREADSHEET_ID', form: 'PORTFOLIO_FORM_ID' };
const SETUP_KEYS = { spreadsheet: 'PORTFOLIO_SETUP_SPREADSHEET_ID', form: 'PORTFOLIO_SETUP_FORM_ID', complete: 'PORTFOLIO_SETUP_COMPLETE' };

/** Run once after replacing the example team emails and public contact email. */
function setupPortfolio() {
  validateSetupConfig_();
  const props = PropertiesService.getScriptProperties();
  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    if (props.getProperty(SETUP_KEYS.complete) === 'true') {
      throw new Error('Portfolio setup is already complete. Use the saved links in the setup guide.');
    }

    let workbookId = props.getProperty(SETUP_KEYS.spreadsheet);
    const workbook = workbookId ? SpreadsheetApp.openById(workbookId) : SpreadsheetApp.create(PORTFOLIO.title + ' Portfolio Data');
    workbookId = workbook.getId();
    props.setProperty(SETUP_KEYS.spreadsheet, workbookId);

    let projectSheet = workbook.getSheetByName('Projects');
    if (!projectSheet) {
      const firstSheet = workbook.getSheets()[0];
      if (firstSheet && firstSheet.getLastRow() === 0) projectSheet = firstSheet.setName('Projects');
      else projectSheet = workbook.insertSheet('Projects');
    }
    if (projectSheet.getLastRow() === 0) projectSheet.getRange(1, 1, 1, PROJECT_HEADERS.length).setValues([PROJECT_HEADERS]);
    projectSheet.setFrozenRows(1);
    projectSheet.getRange(1, 1, 1, PROJECT_HEADERS.length).setFontWeight('bold').setWrap(true);
    projectSheet.setColumnWidths(1, PROJECT_HEADERS.length, 170);
    projectSheet.setColumnWidth(4, 420);
    projectSheet.setColumnWidth(8, 360);

    let formId = props.getProperty(SETUP_KEYS.form);
    let form = formId ? FormApp.openById(formId) : createProjectForm_(props);
    formId = form.getId();
    form = configureProjectForm_(form, workbookId);
    props.setProperty(SETUP_KEYS.form, formId);

    PORTFOLIO.team.forEach(function (member) { workbook.addEditor(member.email); });
    ensureTrigger_('handleProjectSubmission', form);
    ensureTrigger_('handleProjectSheetEdit', workbook);
    props.setProperties({
      [PROPERTY_KEYS.spreadsheet]: workbookId,
      [PROPERTY_KEYS.form]: formId,
      [SETUP_KEYS.complete]: 'true'
    });

    console.log('Workbook (share this with the team): ' + workbook.getUrl());
    console.log('Project Form editor URL (add the image upload question here): ' + form.getEditUrl());
    console.log('Project Form responder URL (send privately to the team): ' + form.getPublishedUrl());
    console.log('Website deployment: after setup, deploy this Apps Script project as a web app.');
  } finally { lock.releaseLock(); }
}

function createProjectForm_(props) {
  const form = FormApp.create(PORTFOLIO.title + ' — Add a project', false);
  props.setProperty(SETUP_KEYS.form, form.getId());
  return form;
}

function configureProjectForm_(form, spreadsheetId) {
  form.setDescription('Submit one project at a time. Valid projects are published automatically.')
    .setCollectEmail(true)
    .setConfirmationMessage('Thanks. Your submission is being checked. Valid projects publish automatically; we will email you if it needs changes.')
    .setDestination(FormApp.DestinationType.SPREADSHEET, spreadsheetId);

  addFormItemIfMissing_(form, FORM_TITLES.title, function () { form.addTextItem().setTitle(FORM_TITLES.title).setHelpText('Keep the title concise (maximum 100 characters).').setRequired(true); });
  addFormItemIfMissing_(form, FORM_TITLES.description, function () { form.addParagraphTextItem().setTitle(FORM_TITLES.description).setHelpText('Write 10–100 words. The submission is checked after you submit.').setRequired(true); });
  addFormItemIfMissing_(form, FORM_TITLES.category, function () { form.addListItem().setTitle(FORM_TITLES.category).setChoiceValues(PORTFOLIO.categories).setRequired(true); });
  addFormItemIfMissing_(form, FORM_TITLES.stack, function () { form.addTextItem().setTitle(FORM_TITLES.stack).setHelpText('Optional. Example: Flutter, Dart, PostgreSQL.'); });
  addFormItemIfMissing_(form, FORM_TITLES.contribution, function () { form.addParagraphTextItem().setTitle(FORM_TITLES.contribution).setHelpText('Optional: what did you personally build?'); });
  addFormItemIfMissing_(form, FORM_TITLES.github, function () { form.addTextItem().setTitle(FORM_TITLES.github).setHelpText('Optional HTTPS link.'); });
  addFormItemIfMissing_(form, FORM_TITLES.demo, function () { form.addTextItem().setTitle(FORM_TITLES.demo).setHelpText('Optional HTTPS demo or download link.'); });
  addFormItemIfMissing_(form, FORM_TITLES.extraLabel, function () { form.addTextItem().setTitle(FORM_TITLES.extraLabel).setHelpText('Optional label for one extra link.'); });
  addFormItemIfMissing_(form, FORM_TITLES.extraUrl, function () { form.addTextItem().setTitle(FORM_TITLES.extraUrl).setHelpText('Optional HTTPS link; provide its label too.'); });
  form.setPublished(true);
  if (PORTFOLIO.restrictRespondersByScript) {
    form.addPublishedReaders(PORTFOLIO.team.map(function (member) { return member.email; }));
  }
  return form;
}

function addFormItemIfMissing_(form, title, addItem) {
  const exists = form.getItems().some(function (item) { return item.getTitle() === title; });
  if (!exists) addItem();
}

function ensureTrigger_(handlerName, source) {
  const exists = ScriptApp.getProjectTriggers().some(function (trigger) {
    return trigger.getHandlerFunction() === handlerName && trigger.getTriggerSourceId() === source.getId();
  });
  if (exists) return;
  const builder = ScriptApp.newTrigger(handlerName);
  if (typeof source.getEditUrl === 'function') builder.forForm(source).onFormSubmit().create();
  else builder.forSpreadsheet(source).onEdit().create();
}

function validateSetupConfig_() {
  if (!PORTFOLIO.contactEmail || PORTFOLIO.contactEmail.indexOf('replace-with-your-team-email') === 0) {
    throw new Error('Set PORTFOLIO.contactEmail to the real shared contact email before setup.');
  }
  if (!Array.isArray(PORTFOLIO.team) || PORTFOLIO.team.length !== 4) {
    throw new Error('Configure exactly four team members in PORTFOLIO.team.');
  }
  const seen = {};
  PORTFOLIO.team.forEach(function (member) {
    const email = String(member.email || '').trim().toLowerCase();
    if (!email || /example\.com$/.test(email) || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      throw new Error('Replace all sample email addresses in PORTFOLIO.team.');
    }
    if (seen[email]) throw new Error('Each teammate must have a unique email address.');
    seen[email] = true;
  });
}

function handleProjectSubmission(event) {
  if (!event || !event.response) throw new Error('This function must run from the Form submit trigger.');
  const response = event.response;
  const respondentEmail = String(response.getRespondentEmail() || '').trim().toLowerCase();
  const member = PORTFOLIO.team.filter(function (candidate) {
    return candidate.email.toLowerCase() === respondentEmail;
  })[0];

  if (!member) return;
  let publicImageIds = [];
  let projectId = '';
  let submissionRowCreated = false;
  try {
    const answers = {};
    response.getItemResponses().forEach(function (itemResponse) {
      answers[itemResponse.getItem().getTitle()] = itemResponse.getResponse();
    });
    const project = {
      id: Utilities.getUuid(), owner: member.displayName,
      title: String(answers[FORM_TITLES.title] || '').trim(),
      description: String(answers[FORM_TITLES.description] || '').trim(),
      category: String(answers[FORM_TITLES.category] || '').trim(),
      stack: String(answers[FORM_TITLES.stack] || '').trim(),
      contribution: String(answers[FORM_TITLES.contribution] || '').trim(),
      github: String(answers[FORM_TITLES.github] || '').trim(),
      demo: String(answers[FORM_TITLES.demo] || '').trim(),
      extraLabel: String(answers[FORM_TITLES.extraLabel] || '').trim(),
      extraUrl: String(answers[FORM_TITLES.extraUrl] || '').trim()
    };
    projectId = project.id;
    const fileIds = getUploadedFileIds_(response);
    const errors = validateProject_(project, fileIds.length);
    if (errors.length) throw new Error(errors.join('\n'));

    const images = fileIds.map(driveThumbnailUrl_);
    const sheet = getPortfolioSpreadsheet_().getSheetByName('Projects');
    if (!sheet) throw new Error('Portfolio project sheet is missing. Run setupPortfolio().');
    publicImageIds = fileIds;
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      appendUnpublishedProject_(sheet, project, images);
      submissionRowCreated = true;
    }
    finally { lock.releaseLock(); }
    makeUploadedImagesPublic_(fileIds);
    const publishLock = LockService.getScriptLock();
    publishLock.waitLock(10000);
    try {
      setProjectPublishedById_(sheet, project.id, true);
    } finally { publishLock.releaseLock(); }
    publicImageIds = [];
    try {
      MailApp.sendEmail(member.email, 'Project published: ' + project.title,
        'Your project is valid and is now published on the portfolio.');
    } catch (mailError) { console.error('Published, but confirmation email could not be sent: ' + mailError); }
  } catch (error) {
    if (submissionRowCreated) rollbackSubmissionProject_(projectId);
    makeUploadedImagesPrivate_(publicImageIds, projectId);
    console.error('Project submission failed' + (projectId ? ' for Project ID ' + projectId : '') + ': ' + String(error.message || error));
    try {
      MailApp.sendEmail(member.email, 'Portfolio project needs changes',
        'Your submission was not published. Please correct it and submit again.\n\n' + String(error.message || error));
    } catch (mailError) { console.error('Submission rejected; email notification failed: ' + mailError); }
  }
}

function appendUnpublishedProject_(sheet, project, imageUrls) {
  sheet.appendRow(projectToRow_(project, imageUrls, false));
  const publishedCell = sheet.getRange(sheet.getLastRow(), 13);
  publishedCell.insertCheckboxes();
  publishedCell.setValue(false);
}

function findProjectRowById_(sheet, projectId) {
  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return 0;
  const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  for (let index = 0; index < ids.length; index++) {
    if (String(ids[index][0] || '') === projectId) return index + 2;
  }
  return 0;
}

function setProjectPublishedById_(sheet, projectId, isPublished) {
  const rowIndex = findProjectRowById_(sheet, projectId);
  if (!rowIndex) throw new Error('Could not find the submitted project row.');
  const publishedCell = sheet.getRange(rowIndex, 13);
  publishedCell.insertCheckboxes();
  publishedCell.setValue(isPublished);
}

function rollbackSubmissionProject_(projectId) {
  const lock = LockService.getScriptLock();
  let lockHeld = false;
  try {
    lock.waitLock(10000);
    lockHeld = true;
    const sheet = getPortfolioSpreadsheet_().getSheetByName('Projects');
    if (!sheet) throw new Error('Portfolio project sheet is missing.');
    setProjectPublishedById_(sheet, projectId, false);
  } catch (cleanupError) {
    console.error('Could not unpublish failed submission for Project ID ' + projectId + ': ' + String(cleanupError.message || cleanupError));
  } finally {
    if (lockHeld) lock.releaseLock();
  }
}

function makeUploadedImagesPrivate_(fileIds, projectId) {
  fileIds.forEach(function (id) {
    try {
      DriveApp.getFileById(id).setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE);
    } catch (cleanupError) {
      console.error('Could not make image private for Project ID ' + projectId + ', file ' + id + ': ' + String(cleanupError.message || cleanupError));
    }
  });
}

function getUploadedFileIds_(formResponse) {
  return formResponse.getItemResponses().reduce(function (ids, itemResponse) {
    if (String(itemResponse.getItem().getType()) !== 'FILE_UPLOAD') return ids;
    const value = itemResponse.getResponse();
    const values = Array.isArray(value) ? value : [value];
    return ids.concat(values.map(function (id) { return String(id || '').trim(); }).filter(Boolean));
  }, []);
}

function makeUploadedImagesPublic_(fileIds) {
  const madePublic = [];
  try {
    return fileIds.map(function (id) {
      const file = DriveApp.getFileById(id);
      if (file.getMimeType().indexOf('image/') !== 0) throw new Error('Every uploaded file must be an image.');
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
      madePublic.push(file);
      return driveThumbnailUrl_(id);
    });
  } catch (error) {
    madePublic.forEach(function (file) {
      try { file.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (cleanupError) {
        console.error('Could not make partially published image private: ' + String(cleanupError.message || cleanupError));
      }
    });
    throw new Error('Could not publish the uploaded images. Check that Drive allows link sharing. ' + error.message);
  }
}

function driveThumbnailUrl_(fileId) {
  return 'https://drive.google.com/thumbnail?id=' + encodeURIComponent(fileId) + '&sz=w1600';
}

function validateProject_(project, imageCount) {
  const errors = [];
  const words = project.description.split(/\s+/).filter(Boolean).length;
  if (!project.title || project.title.length > 100) errors.push('Project title must be 1–100 characters.');
  if (words < 10 || words > 100) errors.push('Project description must contain 10–100 words.');
  if (PORTFOLIO.categories.indexOf(project.category) < 0) errors.push('Choose a listed project category.');
  if (project.stack.length > 160) errors.push('Tech stack must be 160 characters or fewer.');
  if (project.contribution.length > 500) errors.push('Contribution must be 500 characters or fewer.');
  [project.github, project.demo, project.extraUrl].forEach(function (url) {
    if (url && !isHttpsUrl_(url)) errors.push('Optional links must be valid HTTPS URLs.');
  });
  if (!!project.extraLabel !== !!project.extraUrl) errors.push('Provide both the extra link label and its URL, or leave both blank.');
  if (imageCount !== undefined && (imageCount < 1 || imageCount > 8)) errors.push('Upload between 1 and 8 images.');
  if (project.images && project.images.some(function (url) { return !isHttpsUrl_(url); })) errors.push('Every project image must use an HTTPS URL.');
  return errors;
}

function projectToRow_(project, imageUrls, isPublished) {
  return [project.id, project.owner, project.title, project.description, project.category,
    project.stack, project.contribution, JSON.stringify(imageUrls), project.github,
    project.demo, project.extraLabel, project.extraUrl, isPublished === true, new Date()];
}

/** Installable spreadsheet edit trigger: keep timestamps current and make Drive images viewable. */
function handleProjectSheetEdit(event) {
  if (!event || !event.range) return;
  const sheet = event.range.getSheet();
  if (sheet.getName() !== 'Projects') return;
  const firstColumn = event.range.getColumn();
  const lastColumn = event.range.getLastColumn();
  const imageColumnEdited = firstColumn <= 8 && lastColumn >= 8;
  const publishColumnEdited = firstColumn <= 13 && lastColumn >= 13;
  const firstRow = Math.max(event.range.getRow(), 2);
  const lastRow = event.range.getLastRow();
  for (let rowIndex = firstRow; rowIndex <= lastRow; rowIndex++) {
    let projectId = '';
    let sharedImageIds = [];
    try {
      const row = sheet.getRange(rowIndex, 1, 1, PROJECT_HEADERS.length).getValues()[0];
      projectId = String(row[0] || '');
      if (!row.slice(0, 12).some(function (value) { return String(value || '').trim(); })) continue;
      const isPublished = row[12] === true || String(row[12]).toLowerCase() === 'true';
      const publishedCell = sheet.getRange(rowIndex, 13);
      publishedCell.insertCheckboxes();
      publishedCell.setValue(isPublished);
      row[12] = isPublished;
      const project = projectFromRow_(row);
      const validationErrors = validateProject_(project, project.images.length);
      if (project.published && validationErrors.length) {
        publishedCell.setValue(false);
        publishedCell.setNote('Not published: ' + validationErrors.join(' '));
        continue;
      }
      if ((imageColumnEdited || publishColumnEdited) && project.published) {
        project.images.forEach(function (url) {
          const fileId = driveFileId_(url);
          if (!fileId) return;
          const file = DriveApp.getFileById(fileId);
          if (file.getMimeType().indexOf('image/') !== 0) throw new Error('Only image files are allowed in the image column.');
          if (sharedImageIds.indexOf(fileId) < 0) sharedImageIds.push(fileId);
          file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
        });
      }
      publishedCell.setNote('');
      sheet.getRange(rowIndex, 14).setValue(new Date());
    } catch (error) {
      makeUploadedImagesPrivate_(sharedImageIds, projectId || 'unknown project');
      try {
        const publishedCell = sheet.getRange(rowIndex, 13);
        publishedCell.insertCheckboxes();
        publishedCell.setValue(false);
        publishedCell.setNote('Not published: ' + String(error.message || error));
      } catch (statusError) {
        console.error('Could not mark failed row ' + rowIndex + ' unpublished: ' + String(statusError.message || statusError));
      }
      console.error('Project sheet edit failed for row ' + rowIndex + (projectId ? ', Project ID ' + projectId : '') + ': ' + String(error.message || error));
    }
  }
}

/** Read-only data endpoint called by the public portfolio page. */
function getPortfolioData() {
  const workbook = getPortfolioSpreadsheet_();
  const projectSheet = workbook.getSheetByName('Projects');
  if (!projectSheet) throw new Error('Portfolio project sheet is missing. Run setupPortfolio().');

  const projectValues = projectSheet.getDataRange().getValues();
  const projects = projectValues.slice(1).map(projectFromRow_).filter(function (project) {
    return project.published && validateProject_(project, project.images.length).length === 0;
  });
  return {
    title: PORTFOLIO.title,
    contactEmail: PORTFOLIO.contactEmail,
    categories: PORTFOLIO.categories,
    projects: projects
  };
}

function projectFromRow_(row) {
  const project = {
    id: String(row[0] || ''), owner: String(row[1] || ''), title: String(row[2] || ''),
    description: String(row[3] || ''), category: String(row[4] || ''), stack: String(row[5] || ''),
    contribution: String(row[6] || ''), images: parseImageUrls_(row[7]), github: String(row[8] || ''),
    demo: String(row[9] || ''), extraLabel: String(row[10] || ''), extraUrl: String(row[11] || ''),
    published: row[12] === true || String(row[12]).toLowerCase() === 'true'
  };
  return project;
}

function parseImageUrls_(value) {
  if (Array.isArray(value)) return value.map(String).filter(Boolean);
  if (!value) return [];
  try {
    const parsed = JSON.parse(String(value));
    return Array.isArray(parsed) ? parsed.map(String).filter(Boolean) : [];
  } catch (error) {
    return String(value).split(/\r?\n/).map(function (url) { return url.trim(); }).filter(Boolean);
  }
}

function isHttpsUrl_(value) {
  return /^https:\/\/[^\s<>"']+$/i.test(String(value || '').trim());
}

function driveFileId_(url) {
  const value = String(url || '');
  const match = value.match(/drive\.google\.com\/(?:thumbnail\?id=|file\/d\/|open\?id=)([A-Za-z0-9_-]+)/i)
    || value.match(/[?&]id=([A-Za-z0-9_-]+)/i);
  return match ? match[1] : '';
}

function getPortfolioSpreadsheet_() {
  const id = PropertiesService.getScriptProperties().getProperty(PROPERTY_KEYS.spreadsheet);
  if (!id) throw new Error('Portfolio is not configured. Run setupPortfolio() first.');
  return SpreadsheetApp.openById(id);
}

function doGet(event) {
  const callback = String((event && event.parameter && event.parameter.callback) || '').trim();
  const payload = JSON.stringify(getPortfolioData());

  if (!callback) {
    return ContentService.createTextOutput(payload)
      .setMimeType(ContentService.MimeType.JSON);
  }

  if (!/^[A-Za-z_$][\w$]*(?:\.[A-Za-z_$][\w$]*)*$/.test(callback)) {
    throw new Error('Invalid callback name.');
  }

  return ContentService.createTextOutput(callback + '(' + payload + ');')
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
