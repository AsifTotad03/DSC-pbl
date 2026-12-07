/**
 * LIBRAX Student Management Page
 * Student CRUD, Deactivate/Activate (preserving history), Search, Filter & Profile Modal.
 */
import {
  queryStudents,
  getStudentById,
  getNextStudentId,
  getStudentProfileSummary,
  addStudent,
  updateStudent,
  toggleStudentStatus,
  deleteStudent
} from '../services/student-service.js';
import { getState } from '../services/storage.js';
import { openModal, closeModal } from '../components/modal.js';
import { confirmAction } from '../components/confirmation.js';
import { showToast } from '../components/toast.js';
import { escapeHTML, formatCurrency, formatDate } from '../utils/formatters.js';
import { todayISO, addDays } from '../utils/date-utils.js';
import { applyFieldErrors, handleAppError } from '../utils/error-handler.js';
import { renderIcons } from '../utils/icons.js';

export function renderStudentsPage(container) {
  const filters = {
    search: '',
    department: 'all',
    status: 'all'
  };

  function draw() {
    const allStudents = queryStudents({});
    const departments = Array.from(new Set(allStudents.map((s) => s.department))).sort();
    const students = queryStudents(filters);

    container.innerHTML = `
      <div class="page-header">
        <div>
          <h1>Student Membership Directory</h1>
          <p class="text-muted" style="margin:0;">Manage member accounts, borrowing limits, active status, and individual borrowing histories (${students.length} shown).</p>
        </div>
        <button type="button" class="btn btn-primary" id="btn-add-student">
          <i data-lucide="user-plus" style="width:16px;height:16px;"></i>
          <span>Register Student</span>
        </button>
      </div>

      <div class="glass-card" style="margin-bottom:1.25rem;">
        <div class="toolbar" style="margin-bottom:0;">
          <div class="input-with-icon" style="flex:1;min-width:220px;">
            <span class="input-icon"><i data-lucide="search" style="width:16px;height:16px;"></i></span>
            <input type="search" class="form-control" id="student-search" placeholder="Search by ID, name, email, or course..." value="${escapeHTML(filters.search)}" />
          </div>
          <div class="toolbar-group">
            <select class="form-control" id="student-dept-filter" style="width:auto;" aria-label="Filter by department">
              <option value="all">All Departments</option>
              ${departments.map((d) => `<option value="${escapeHTML(d)}" ${filters.department === d ? 'selected' : ''}>${escapeHTML(d)}</option>`).join('')}
            </select>
            <select class="form-control" id="student-status-filter" style="width:auto;" aria-label="Filter by status">
              <option value="all" ${filters.status === 'all' ? 'selected' : ''}>All Statuses</option>
              <option value="Active" ${filters.status === 'Active' ? 'selected' : ''}>Active</option>
              <option value="Inactive" ${filters.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
            </select>
          </div>
        </div>
      </div>

      ${
        students.length === 0
          ? `<div class="empty-state">
              <div class="empty-state-icon"><i data-lucide="users"></i></div>
              <h3>No Students Found</h3>
              <p class="text-muted">Adjust your search or filter criteria, or register a new student.</p>
            </div>`
          : `<div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Student ID</th>
                    <th>Name & Contact</th>
                    <th>Department / Course</th>
                    <th>Sem</th>
                    <th>Membership</th>
                    <th>Limit</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  ${students
                    .map((s) => {
                      const summary = getStudentProfileSummary(s.studentId);
                      const activeLoans = summary?.currentIssued.length || 0;
                      return `
                        <tr>
                          <td class="mono">${escapeHTML(s.studentId)}</td>
                          <td>
                            <strong>${escapeHTML(s.fullName)}</strong>
                            <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(s.email)} · ${escapeHTML(s.phone)}</div>
                          </td>
                          <td>
                            <div>${escapeHTML(s.department)}</div>
                            <div class="text-muted" style="font-size:0.78rem;">${escapeHTML(s.course)}</div>
                          </td>
                          <td>Sem ${s.semester}</td>
                          <td>
                            <span class="badge badge-info">${escapeHTML(s.membershipType)}</span>
                            <div class="text-muted" style="font-size:0.74rem;">Exp: ${formatDate(s.membershipExpiry)}</div>
                          </td>
                          <td>${activeLoans} / ${s.borrowingLimit}</td>
                          <td>
                            <span class="badge ${s.status === 'Active' ? 'badge-success' : 'badge-danger'}">
                              ${escapeHTML(s.status)}
                            </span>
                          </td>
                          <td>
                            <div class="toolbar-group">
                              <button type="button" class="btn btn-ghost btn-sm" data-stu-profile="${escapeHTML(s.studentId)}">Profile</button>
                              <button type="button" class="btn btn-secondary btn-sm" data-stu-edit="${escapeHTML(s.studentId)}">Edit</button>
                              <button type="button" class="btn ${s.status === 'Active' ? 'btn-danger' : 'btn-success'} btn-sm" data-stu-toggle="${escapeHTML(s.studentId)}">
                                ${s.status === 'Active' ? 'Deactivate' : 'Activate'}
                              </button>
                            </div>
                          </td>
                        </tr>
                      `;
                    })
                    .join('')}
                </tbody>
              </table>
            </div>`
      }
    `;

    renderIcons(container);
    bindEvents();
  }

  function bindEvents() {
    document.getElementById('btn-add-student')?.addEventListener('click', () => openStudentFormModal(null));

    document.getElementById('student-search')?.addEventListener('input', (e) => {
      filters.search = e.target.value;
      draw();
      const restored = document.getElementById('student-search');
      if (restored) {
        restored.focus();
        restored.setSelectionRange(restored.value.length, restored.value.length);
      }
    });

    document.getElementById('student-dept-filter')?.addEventListener('change', (e) => {
      filters.department = e.target.value;
      draw();
    });

    document.getElementById('student-status-filter')?.addEventListener('change', (e) => {
      filters.status = e.target.value;
      draw();
    });

    container.querySelectorAll('[data-stu-profile]').forEach((btn) => {
      btn.addEventListener('click', () => openStudentProfileModal(btn.dataset.stuProfile));
    });

    container.querySelectorAll('[data-stu-edit]').forEach((btn) => {
      btn.addEventListener('click', () => openStudentFormModal(btn.dataset.stuEdit));
    });

    container.querySelectorAll('[data-stu-toggle]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const stu = getStudentById(btn.dataset.stuToggle);
        if (!stu) return;
        const actionLabel = stu.status === 'Active' ? 'Deactivate' : 'Activate';
        const ok = await confirmAction({
          title: `${actionLabel} Student`,
          message:
            stu.status === 'Active'
              ? `Deactivate ${stu.fullName}? They will not be able to borrow new books, while all borrowing and fine history is preserved.`
              : `Reactivate ${stu.fullName}'s library membership?`,
          confirmText: actionLabel,
          variant: stu.status === 'Active' ? 'danger' : 'primary'
        });
        if (!ok) return;
        try {
          const updated = toggleStudentStatus(stu.studentId);
          showToast(`${updated.fullName} is now ${updated.status}.`, 'success', 'Status Updated');
          draw();
        } catch (err) {
          handleAppError(err, 'Student Status');
        }
      });
    });
  }

  function openStudentProfileModal(studentId) {
    const summary = getStudentProfileSummary(studentId);
    if (!summary) return;
    const { student, isMembershipValid, currentIssued, overdueLoans, history, fineHistory, outstandingFines } = summary;
    const currency = getState().settings.currency;

    openModal({
      title: `Student Profile · ${student.fullName}`,
      size: 'lg',
      bodyHTML: `
        <div class="form-grid" style="margin-bottom:1.1rem;">
          <div class="step-check"><span>Student ID</span><strong class="mono">${escapeHTML(student.studentId)}</strong></div>
          <div class="step-check"><span>Account Status</span><span class="badge ${isMembershipValid ? 'badge-success' : 'badge-danger'}">${escapeHTML(student.status)} ${student.status === 'Active' && !isMembershipValid ? '(Expired)' : ''}</span></div>
          <div class="step-check"><span>Department / Course</span><strong>${escapeHTML(student.department)} · ${escapeHTML(student.course)} (Sem ${student.semester})</strong></div>
          <div class="step-check"><span>Borrowing Quota</span><strong>${currentIssued.length} / ${student.borrowingLimit} Books</strong></div>
          <div class="step-check"><span>Overdue Loans</span><strong style="color:${overdueLoans.length ? 'var(--danger)' : 'var(--success)'};">${overdueLoans.length}</strong></div>
          <div class="step-check"><span>Outstanding Fines</span><strong style="color:${outstandingFines ? 'var(--danger)' : 'var(--success)'};">${formatCurrency(outstandingFines, currency)}</strong></div>
        </div>

        <h4 style="margin-top:0.5rem;">Current Issued Books (${currentIssued.length})</h4>
        ${
          currentIssued.length === 0
            ? `<p class="text-muted">No books currently issued.</p>`
            : `<div class="table-wrap" style="margin-bottom:1rem;"><table class="data-table">
                <thead><tr><th>Txn ID</th><th>Book</th><th>Issued</th><th>Due</th><th>State</th></tr></thead>
                <tbody>
                  ${currentIssued
                    .map(
                      (t) => `
                    <tr>
                      <td class="mono">${escapeHTML(t.transactionId)}</td>
                      <td>${escapeHTML(t.bookTitle)}</td>
                      <td>${formatDate(t.issueDate)}</td>
                      <td>${formatDate(t.dueDate)}</td>
                      <td><span class="badge ${t.overdueDays > 0 ? 'badge-danger' : 'badge-info'}">${t.overdueDays > 0 ? `${t.overdueDays}d Overdue` : 'On Time'}</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table></div>`
        }

        <h4>Complete Borrowing History (${history.length})</h4>
        ${
          history.length === 0
            ? `<p class="text-muted">No borrowing history recorded.</p>`
            : `<div class="table-wrap" style="margin-bottom:1rem;"><table class="data-table">
                <thead><tr><th>Txn ID</th><th>Book</th><th>Issue Date</th><th>Return Date</th><th>Status</th></tr></thead>
                <tbody>
                  ${history
                    .map(
                      (t) => `
                    <tr>
                      <td class="mono">${escapeHTML(t.transactionId)}</td>
                      <td>${escapeHTML(t.bookTitle)}</td>
                      <td>${formatDate(t.issueDate)}</td>
                      <td>${formatDate(t.returnDate)}</td>
                      <td><span class="badge ${t.status === 'Returned' ? 'badge-success' : 'badge-info'}">${escapeHTML(t.status)}</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table></div>`
        }

        <h4>Fine History (${fineHistory.length})</h4>
        ${
          fineHistory.length === 0
            ? `<p class="text-muted" style="margin:0;">Clean record — no fines assessed.</p>`
            : `<div class="table-wrap"><table class="data-table">
                <thead><tr><th>Fine ID</th><th>Book</th><th>Overdue</th><th>Amount</th><th>Status</th></tr></thead>
                <tbody>
                  ${fineHistory
                    .map(
                      (f) => `
                    <tr>
                      <td class="mono">${escapeHTML(f.fineId)}</td>
                      <td>${escapeHTML(f.bookTitle)}</td>
                      <td>${f.overdueDays} days</td>
                      <td>${formatCurrency(f.amount, currency)}</td>
                      <td><span class="badge ${f.status === 'Paid' ? 'badge-success' : 'badge-danger'}">${escapeHTML(f.status)}</span></td>
                    </tr>`
                    )
                    .join('')}
                </tbody>
              </table></div>`
        }
      `,
      footerHTML: `
        <button type="button" class="btn btn-danger" id="profile-delete-stu">Delete Record</button>
        <button type="button" class="btn btn-secondary" data-modal-close>Close</button>
      `,
      onMount: (dialog) => {
        dialog.querySelector('#profile-delete-stu')?.addEventListener('click', async () => {
          const ok = await confirmAction({
            title: 'Delete Student Record',
            message: `Permanently delete ${student.fullName} (${student.studentId})?`,
            confirmText: 'Delete Student'
          });
          if (!ok) return;
          try {
            deleteStudent(student.studentId);
            showToast(`Deleted student ${student.fullName}.`, 'success', 'Student Deleted');
            closeModal();
            draw();
          } catch (err) {
            handleAppError(err, 'Delete Student');
          }
        });
      }
    });
  }

  function openStudentFormModal(editingId) {
    const isEdit = Boolean(editingId);
    const existing = isEdit ? getStudentById(editingId) : null;
    const settings = getState().settings;
    const today = todayISO();

    openModal({
      title: isEdit ? `Edit Student · ${existing.studentId}` : 'Register New Student',
      size: 'lg',
      bodyHTML: `
        <form id="student-form" novalidate>
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Student ID <span class="required">*</span></label>
              <input class="form-control mono" name="studentId" value="${escapeHTML(existing?.studentId || getNextStudentId())}" ${isEdit ? 'readonly' : ''} required />
              <div class="error-hint" data-error-for="studentId"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Full Name <span class="required">*</span></label>
              <input class="form-control" name="fullName" value="${escapeHTML(existing?.fullName || '')}" required />
              <div class="error-hint" data-error-for="fullName"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Email <span class="required">*</span></label>
              <input type="email" class="form-control" name="email" value="${escapeHTML(existing?.email || '')}" placeholder="student@college.edu" required />
              <div class="error-hint" data-error-for="email"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Phone <span class="required">*</span></label>
              <input class="form-control" name="phone" value="${escapeHTML(existing?.phone || '')}" placeholder="9845011299" required />
              <div class="error-hint" data-error-for="phone"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Department <span class="required">*</span></label>
              <input class="form-control" name="department" value="${escapeHTML(existing?.department || 'Computer Science')}" required />
              <div class="error-hint" data-error-for="department"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Course <span class="required">*</span></label>
              <input class="form-control" name="course" value="${escapeHTML(existing?.course || 'B.Tech CSE')}" required />
              <div class="error-hint" data-error-for="course"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Semester (1–10) <span class="required">*</span></label>
              <input type="number" min="1" max="10" class="form-control" name="semester" value="${escapeHTML(existing?.semester ?? 3)}" required />
              <div class="error-hint" data-error-for="semester"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Membership Type</label>
              <select class="form-control" name="membershipType">
                <option value="Standard" ${existing?.membershipType === 'Standard' ? 'selected' : ''}>Standard</option>
                <option value="Honors" ${existing?.membershipType === 'Honors' ? 'selected' : ''}>Honors</option>
                <option value="Research" ${existing?.membershipType === 'Research' ? 'selected' : ''}>Research</option>
              </select>
            </div>
            <div class="form-group">
              <label class="form-label">Registration Date <span class="required">*</span></label>
              <input type="date" class="form-control" name="registrationDate" value="${escapeHTML(existing?.registrationDate || today)}" required />
              <div class="error-hint" data-error-for="registrationDate"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Membership Expiry <span class="required">*</span></label>
              <input type="date" class="form-control" name="membershipExpiry" value="${escapeHTML(existing?.membershipExpiry || addDays(today, 365))}" required />
              <div class="error-hint" data-error-for="membershipExpiry"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Borrowing Limit <span class="required">*</span></label>
              <input type="number" min="1" max="15" class="form-control" name="borrowingLimit" value="${escapeHTML(existing?.borrowingLimit ?? settings.defaultBorrowingLimit)}" required />
              <div class="error-hint" data-error-for="borrowingLimit"></div>
            </div>
            <div class="form-group">
              <label class="form-label">Account Status</label>
              <select class="form-control" name="status">
                <option value="Active" ${existing?.status !== 'Inactive' ? 'selected' : ''}>Active</option>
                <option value="Inactive" ${existing?.status === 'Inactive' ? 'selected' : ''}>Inactive</option>
              </select>
            </div>
          </div>
        </form>
      `,
      footerHTML: `
        <button type="button" class="btn btn-secondary" data-modal-close>Cancel</button>
        <button type="submit" form="student-form" class="btn btn-primary">${isEdit ? 'Save Changes' : 'Register Student'}</button>
      `,
      onMount: (dialog) => {
        const form = dialog.querySelector('#student-form');
        form?.addEventListener('submit', (e) => {
          e.preventDefault();
          const payload = Object.fromEntries(new FormData(form).entries());
          try {
            if (isEdit) {
              updateStudent(editingId, payload);
              showToast(`Updated ${payload.fullName}.`, 'success', 'Student Updated');
            } else {
              addStudent(payload);
              showToast(`Registered ${payload.fullName} (${payload.studentId}).`, 'success', 'Student Registered');
            }
            closeModal();
            draw();
          } catch (err) {
            if (err.fieldErrors) applyFieldErrors(form, err.fieldErrors);
            handleAppError(err, isEdit ? 'Update Student' : 'Register Student');
          }
        });
      }
    });
  }

  draw();
}
