<script>
  import { appStore } from './stores.js';
  import { uid, todayISO, formatCurrency, formatDate } from './utils.js';
  import { onMount, afterUpdate } from 'svelte';
  import Chart from 'chart.js/auto';

  let budgetChartCanvas, taskChartCanvas, crewChartCanvas, supplierChartCanvas;
  let budgetChart, taskChart, crewChart, supplierChart;

  const navItems = ['Home', 'Projects', 'Tasks', 'Budget', 'Settings'];
  const projectStatuses = ['prep', 'active shoot', 'wrap', 'archived'];
  const priorityOptions = ['low', 'normal', 'high', 'urgent'];
  const taskGroups = ['pre-production', 'shoot day', 'wrap', 'post wrap admin'];
  const bookingStatuses = ['not started', 'inquiry sent', 'option held', 'confirmed', 'cancelled', 'issue'];
  const paymentStatuses = ['not required', 'pending approval', 'pending payment', 'deposit paid', 'paid', 'disputed'];
  const changeTypes = ['call time update', 'location update', 'added crew', 'removed crew', 'vehicle cancelled', 'supplier updated', 'schedule update', 'budget addition', 'permit change', 'catering update', 'accommodation update', 'other'];
  const budgetStatuses = ['forecast', 'committed', 'paid', 'needs review'];
  const noteTypes = ['info', 'issue', 'update', 'decision'];
  const crewStatuses = ['not contacted', 'pending', 'confirmed', 'declined', 'replaced'];
  const travelStatuses = ['not needed', 'pending', 'booked', 'arrived', 'issue'];
  const accommodationStatuses = ['not needed', 'pending', 'booked', 'checked in', 'issue'];
  const supplierCategories = ['equipment', 'transport', 'hotels', 'catering', 'locations', 'permits', 'insurance', 'security', 'medical', 'post support', 'miscellaneous'];
  const budgetCategories = ['crew', 'camera', 'lighting', 'grip', 'sound', 'art', 'wardrobe', 'makeup', 'locations', 'transport', 'travel', 'accommodation', 'catering', 'post', 'insurance', 'permits', 'misc'];

  let activeView = 'Home';
  let selectedProjectId = '';
  let projectFilter = 'all';
  let taskFilter = 'open';
  let showProjectForm = false;
  let showCrewForm = false;
  let showSupplierForm = false;
  let showTaskForm = false;
  let showBudgetForm = false;
  let showChangeForm = false;
  let showShootDayForm = false;
  let showNoteForm = false;
  let dashboardShootDayId = '';

  let projectForm = blankProject();
  let crewForm = blankCrew();
  let supplierForm = blankSupplier();
  let taskForm = blankTask();
  let budgetForm = blankBudget();
  let changeForm = blankChange();
  let shootDayForm = blankShootDay();
  let noteForm = blankNote();

  $: data = $appStore;
  $: projects = data.projects || [];
  $: activeProjects = projects.filter((project) => project.status !== 'archived');
  $: selectedProjectId = selectedProjectId || projects[0]?.id || '';
  $: currentProject = projects.find((project) => project.id === selectedProjectId) || null;
  $: projectCrew = (data.crew || []).filter((item) => item.projectId === selectedProjectId);
  $: projectSuppliers = (data.suppliers || []).filter((item) => item.projectId === selectedProjectId);
  $: projectTasks = (data.tasks || []).filter((item) => item.projectId === selectedProjectId);
  $: projectBudget = (data.budgetItems || []).filter((item) => item.projectId === selectedProjectId);
  $: projectChanges = (data.changes || []).filter((item) => item.projectId === selectedProjectId).sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
  $: projectShootDays = (data.shootDays || []).filter((item) => item.projectId === selectedProjectId).sort((a, b) => a.date.localeCompare(b.date));
  $: currentShootDay = projectShootDays.find((item) => item.id === dashboardShootDayId) || projectShootDays[0] || null;
  $: dayNotes = dashboardShootDayId ? (data.runningNotes || []).filter((item) => item.shootDayId === dashboardShootDayId).sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)) : [];
  $: openTasks = (data.tasks || []).filter((task) => !task.completed);
  $: urgentTasks = openTasks.filter((task) => task.priority === 'urgent');
  $: todayTasks = openTasks.filter((task) => task.deadlineDate === todayISO());
  $: pendingSuppliers = (data.suppliers || []).filter((supplier) => supplier.bookingStatus !== 'confirmed');
  $: budgetWarnings = (data.budgetItems || []).filter((item) => Number(item.actual) + Number(item.pending) > Number(item.estimated));
  $: totals = {
    estimated: projectBudget.reduce((sum, item) => sum + Number(item.estimated || 0), 0),
    actual: projectBudget.reduce((sum, item) => sum + Number(item.actual || 0), 0),
    pending: projectBudget.reduce((sum, item) => sum + Number(item.pending || 0), 0)
  };
  $: totals.projected = totals.actual + totals.pending;
  $: totals.variance = totals.projected - totals.estimated;
  $: filteredProjects = projectFilter === 'all' ? projects : projects.filter((project) => project.status === projectFilter);
  $: filteredTasks = projectTasks.filter((task) => {
    if (taskFilter === 'all') return true;
    if (taskFilter === 'open') return !task.completed;
    if (taskFilter === 'urgent') return task.priority === 'urgent' && !task.completed;
    if (taskFilter === 'overdue') return !task.completed && task.deadlineDate < todayISO();
    if (taskFilter === 'done') return task.completed;
    return true;
  });

  $: budgetByCategory = budgetCategories.map(cat => ({
    category: cat,
    total: projectBudget.filter(item => item.category === cat).reduce((sum, item) => sum + Number(item.actual || 0) + Number(item.pending || 0), 0)
  })).filter(c => c.total > 0);

  $: taskStats = {
    open: projectTasks.filter(t => !t.completed).length,
    completed: projectTasks.filter(t => t.completed).length,
    urgent: projectTasks.filter(t => t.priority === 'urgent' && !t.completed).length
  };

  $: crewStats = {
    confirmed: projectCrew.filter(c => c.confirmationStatus === 'confirmed').length,
    pending: projectCrew.filter(c => c.confirmationStatus === 'pending').length,
    declined: projectCrew.filter(c => c.confirmationStatus === 'declined').length,
    notContacted: projectCrew.filter(c => c.confirmationStatus === 'not contacted').length
  };

  $: supplierStats = {
    confirmed: projectSuppliers.filter(s => s.bookingStatus === 'confirmed').length,
    pending: projectSuppliers.filter(s => ['not started', 'inquiry sent', 'option held'].includes(s.bookingStatus)).length,
    issue: projectSuppliers.filter(s => s.bookingStatus === 'issue').length,
    cancelled: projectSuppliers.filter(s => s.bookingStatus === 'cancelled').length
  };

  function initCharts() {
    const chartColors = {
      primary: '#5dd39e',
      secondary: '#76e5ff',
      warning: '#f4d35e',
      danger: '#ff6b6b',
      muted: '#4a5568',
      dark: '#1a202c'
    };

    if (budgetChartCanvas && budgetByCategory.length > 0) {
      if (budgetChart) budgetChart.destroy();
      budgetChart = new Chart(budgetChartCanvas, {
        type: 'doughnut',
        data: {
          labels: budgetByCategory.map(b => b.category),
          datasets: [{
            data: budgetByCategory.map(b => b.total),
            backgroundColor: [
              '#5dd39e', '#76e5ff', '#f4d35e', '#ff6b6b', '#a78bfa',
              '#f472b6', '#38bdf8', '#34d399', '#fbbf24', '#f87171',
              '#818cf8', '#c084fc', '#22d3ee', '#10b981', '#f59e0b'
            ],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'right', labels: { color: '#9eb1c0', font: { size: 11 }, padding: 12 } }
          }
        }
      });
    }

    if (taskChartCanvas) {
      if (taskChart) taskChart.destroy();
      taskChart = new Chart(taskChartCanvas, {
        type: 'bar',
        data: {
          labels: ['Open', 'Completed', 'Urgent'],
          datasets: [{
            data: [taskStats.open, taskStats.completed, taskStats.urgent],
            backgroundColor: [chartColors.secondary, chartColors.primary, chartColors.danger],
            borderRadius: 8,
            barThickness: 32
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { color: '#9eb1c0' }, grid: { color: 'rgba(255,255,255,0.05)' } },
            x: { ticks: { color: '#9eb1c0' }, grid: { display: false } }
          }
        }
      });
    }

    if (crewChartCanvas) {
      if (crewChart) crewChart.destroy();
      crewChart = new Chart(crewChartCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Confirmed', 'Pending', 'Declined', 'Not Contacted'],
          datasets: [{
            data: [crewStats.confirmed, crewStats.pending, crewStats.declined, crewStats.notContacted],
            backgroundColor: [chartColors.primary, chartColors.warning, chartColors.danger, chartColors.muted],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#9eb1c0', font: { size: 11 }, padding: 12 } }
          }
        }
      });
    }

    if (supplierChartCanvas) {
      if (supplierChart) supplierChart.destroy();
      supplierChart = new Chart(supplierChartCanvas, {
        type: 'doughnut',
        data: {
          labels: ['Confirmed', 'Pending', 'Issue', 'Cancelled'],
          datasets: [{
            data: [supplierStats.confirmed, supplierStats.pending, supplierStats.issue, supplierStats.cancelled],
            backgroundColor: [chartColors.primary, chartColors.warning, chartColors.danger, chartColors.muted],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { position: 'bottom', labels: { color: '#9eb1c0', font: { size: 11 }, padding: 12 } }
          }
        }
      });
    }
  }

  afterUpdate(() => {
    if (activeView === 'Home' || activeView === 'Tasks') {
      initCharts();
    }
  });

  function blankProject() {
    return {
      id: '', name: '', client: '', productionCompany: '', producer: '', pm: '', lineProducer: '', projectType: '', baseLocation: '', prepStartDate: todayISO(), startDate: todayISO(), endDate: todayISO(), wrapDate: todayISO(), status: 'prep', notes: ''
    };
  }

  function blankCrew() {
    return {
      id: '', projectId: selectedProjectId, fullName: '', role: '', department: '', phone: '', email: '', emergencyContactName: '', emergencyContactPhone: '', callTime: '', wrapTime: '', pickupRequired: 'No', travelStatus: 'pending', confirmationStatus: 'pending', accommodationStatus: 'not needed', dietaryNote: '', accessNote: '', parkingNote: '', notes: ''
    };
  }

  function blankSupplier() {
    return {
      id: '', projectId: selectedProjectId, category: 'equipment', supplierName: '', serviceDescription: '', contactPerson: '', phone: '', email: '', bookingStatus: 'not started', paymentStatus: 'pending approval', dueDate: todayISO(), confirmationReference: '', costEstimate: 0, actualCost: 0, invoiceReceived: 'no', invoicePaid: 'no', notes: ''
    };
  }

  function blankTask() {
    return {
      id: '', projectId: selectedProjectId, title: '', description: '', taskGroup: 'pre-production', priority: 'normal', deadlineDate: todayISO(), deadlineTime: '', owner: '', linkedShootDayId: '', linkedSupplierId: '', linkedCrewId: '', completed: false, completedAt: '', createdAt: new Date().toISOString(), notes: ''
    };
  }

  function blankBudget() {
    return {
      id: '', projectId: selectedProjectId, category: 'crew', lineItem: '', estimated: 0, actual: 0, pending: 0, status: 'forecast', notes: ''
    };
  }

  function blankChange() {
    return {
      id: '', projectId: selectedProjectId, shootDayId: dashboardShootDayId, timestamp: new Date().toISOString(), changeType: 'other', whatChanged: '', oldValue: '', newValue: '', changedBy: '', affectedDepartment: '', communicated: 'no', communicatedTo: '', note: ''
    };
  }

  function blankShootDay() {
    return {
      id: '', projectId: selectedProjectId, dayNumber: '', date: todayISO(), location: '', address: '', firstCall: '', weatherNote: '', parking: '', accessNotes: '', riskNotes: '', cateringStatus: 'pending', transportStatus: 'pending', status: 'planned'
    };
  }

  function blankNote() {
    return {
      id: '', projectId: selectedProjectId, shootDayId: dashboardShootDayId, createdAt: new Date().toISOString(), noteType: 'info', content: '', author: currentProject?.pm || ''
    };
  }

  function openProjectForm(project = null) {
    projectForm = project ? { ...project } : blankProject();
    showProjectForm = true;
  }

  function saveProject() {
    const payload = { ...projectForm };
    if (!payload.id) payload.id = uid('project');
    appStore.update((state) => {
      const exists = state.projects.some((item) => item.id === payload.id);
      const projects = exists
        ? state.projects.map((item) => item.id === payload.id ? payload : item)
        : [payload, ...state.projects];
      return { ...state, projects };
    });
    selectedProjectId = payload.id;
    showProjectForm = false;
    projectForm = blankProject();
  }

  function openCrewForm(item = null) {
    crewForm = item ? { ...item } : blankCrew();
    crewForm.projectId = selectedProjectId;
    showCrewForm = true;
  }

  function saveCrew() {
    const payload = { ...crewForm, projectId: selectedProjectId };
    if (!payload.id) payload.id = uid('crew');
    appStore.update((state) => {
      const exists = state.crew.some((item) => item.id === payload.id);
      const crew = exists
        ? state.crew.map((item) => item.id === payload.id ? payload : item)
        : [payload, ...state.crew];
      return { ...state, crew };
    });
    showCrewForm = false;
    crewForm = blankCrew();
  }

  function openSupplierForm(item = null) {
    supplierForm = item ? { ...item } : blankSupplier();
    supplierForm.projectId = selectedProjectId;
    showSupplierForm = true;
  }

  function saveSupplier() {
    const payload = { ...supplierForm, projectId: selectedProjectId };
    if (!payload.id) payload.id = uid('supplier');
    appStore.update((state) => {
      const exists = state.suppliers.some((item) => item.id === payload.id);
      const suppliers = exists
        ? state.suppliers.map((item) => item.id === payload.id ? payload : item)
        : [payload, ...state.suppliers];
      return { ...state, suppliers };
    });
    showSupplierForm = false;
    supplierForm = blankSupplier();
  }

  function openTaskForm(item = null) {
    taskForm = item ? { ...item } : blankTask();
    taskForm.projectId = selectedProjectId;
    if (!taskForm.linkedShootDayId && dashboardShootDayId) taskForm.linkedShootDayId = dashboardShootDayId;
    showTaskForm = true;
  }

  function saveTask() {
    const payload = { ...taskForm, projectId: selectedProjectId };
    if (!payload.id) payload.id = uid('task');
    appStore.update((state) => {
      const exists = state.tasks.some((item) => item.id === payload.id);
      const tasks = exists
        ? state.tasks.map((item) => item.id === payload.id ? payload : item)
        : [payload, ...state.tasks];
      return { ...state, tasks };
    });
    showTaskForm = false;
    taskForm = blankTask();
  }

  function toggleTaskComplete(taskId) {
    appStore.update((state) => ({
      ...state,
      tasks: state.tasks.map((task) => task.id === taskId ? { ...task, completed: !task.completed, completedAt: !task.completed ? new Date().toISOString() : '' } : task)
    }));
  }

  function openBudgetForm(item = null) {
    budgetForm = item ? { ...item } : blankBudget();
    budgetForm.projectId = selectedProjectId;
    showBudgetForm = true;
  }

  function saveBudget() {
    const payload = {
      ...budgetForm,
      projectId: selectedProjectId,
      estimated: Number(budgetForm.estimated || 0),
      actual: Number(budgetForm.actual || 0),
      pending: Number(budgetForm.pending || 0)
    };
    if (!payload.id) payload.id = uid('budget');
    appStore.update((state) => {
      const exists = state.budgetItems.some((item) => item.id === payload.id);
      const budgetItems = exists
        ? state.budgetItems.map((item) => item.id === payload.id ? payload : item)
        : [payload, ...state.budgetItems];
      return { ...state, budgetItems };
    });
    showBudgetForm = false;
    budgetForm = blankBudget();
  }

  function openChangeForm() {
    changeForm = blankChange();
    showChangeForm = true;
  }

  function saveChange() {
    const payload = { ...changeForm, projectId: selectedProjectId, shootDayId: dashboardShootDayId, timestamp: new Date().toISOString() };
    if (!payload.id) payload.id = uid('change');
    appStore.update((state) => ({ ...state, changes: [payload, ...state.changes] }));
    showChangeForm = false;
    changeForm = blankChange();
  }

  function openShootDayForm(item = null) {
    shootDayForm = item ? { ...item } : blankShootDay();
    shootDayForm.projectId = selectedProjectId;
    showShootDayForm = true;
  }

  function saveShootDay() {
    const payload = { ...shootDayForm, projectId: selectedProjectId };
    if (!payload.id) payload.id = uid('shoot');
    appStore.update((state) => {
      const exists = state.shootDays.some((item) => item.id === payload.id);
      const shootDays = exists
        ? state.shootDays.map((item) => item.id === payload.id ? payload : item)
        : [payload, ...state.shootDays];
      return { ...state, shootDays };
    });
    dashboardShootDayId = payload.id;
    showShootDayForm = false;
    shootDayForm = blankShootDay();
  }

  function openNoteForm() {
    noteForm = blankNote();
    showNoteForm = true;
  }

  function saveNote() {
    const payload = { ...noteForm, projectId: selectedProjectId, shootDayId: dashboardShootDayId, createdAt: new Date().toISOString() };
    if (!payload.id) payload.id = uid('note');
    appStore.update((state) => ({ ...state, runningNotes: [payload, ...state.runningNotes] }));
    showNoteForm = false;
    noteForm = blankNote();
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `pm-central-backup-${todayISO()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  function importData(event) {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        appStore.importData(parsed);
      } catch (error) {
        alert('Import failed. Please use a valid PM Central JSON export.');
      }
    };
    reader.readAsText(file);
    event.target.value = '';
  }

  function resetDemo() {
    if (confirm('Reset PM Central to the starter demo data?')) {
      appStore.reset();
      activeView = 'Home';
    }
  }

  function removeItem(collection, id) {
    if (!confirm('Delete this item?')) return;
    appStore.update((state) => ({
      ...state,
      [collection]: state[collection].filter((item) => item.id !== id)
    }));
  }

  function statusTone(value = '') {
    const v = value.toLowerCase();
    if (['confirmed', 'complete', 'completed', 'booked', 'arrived', 'paid', 'communicated', 'yes', 'active shoot', 'live'].includes(v)) return 'good';
    if (['issue', 'urgent', 'disputed', 'cancelled', 'declined', 'replaced', 'needs review'].includes(v)) return 'bad';
    if (['pending', 'option held', 'inquiry sent', 'deposit paid', 'forecast', 'prep'].includes(v)) return 'warn';
    return 'neutral';
  }

  function jumpToProject(projectId, view = 'Projects') {
    selectedProjectId = projectId;
    activeView = view;
  }
</script>

<svelte:head>
  <title>PM Central</title>
</svelte:head>

<div class="app-shell">
  <aside class="sidebar">
    <div class="brand">
      <div class="brand-mark">PM</div>
      <div>
        <h1>PM Central</h1>
        <p>Prep and shoot-day control</p>
      </div>
    </div>

    <nav>
      {#each navItems as item}
        <button class:active={activeView === item} on:click={() => activeView = item}>{item}</button>
      {/each}
    </nav>

    <div class="sidebar-meta card compact">
      <strong>Today</strong>
      <span>{formatDate(todayISO())}</span>
      <span>{urgentTasks.length} urgent tasks</span>
      <span>{pendingSuppliers.length} supplier items open</span>
    </div>
  </aside>

  <main class="content">
    <header class="topbar">
      <div>
        <h2>{activeView}</h2>
        <p>{currentProject ? `${currentProject.name} · ${currentProject.productionCompany}` : 'Create a project to begin'}</p>
      </div>
      <div class="top-actions">
        {#if activeView === 'Projects'}<button on:click={() => openProjectForm()}>New Project</button>{/if}
        {#if activeView === 'Tasks' && currentProject}<button on:click={() => openTaskForm()}>New Task</button>{/if}
        {#if activeView === 'Budget' && currentProject}<button on:click={() => openBudgetForm()}>New Cost Line</button>{/if}
      </div>
    </header>

{#if activeView === 'Home'}
      <section class="grid two-up">
        <div class="card hero home-hero">
          <div>
            <span class="eyebrow">Operations snapshot</span>
            <h3>{activeProjects.length} active projects</h3>
            <p>Production overview and key metrics</p>
          </div>
          <div class="hero-actions">
            <button on:click={() => activeView = 'Projects'}>Open projects</button>
            <button class="secondary" on:click={() => currentProject && (activeView = 'Tasks')}>Review tasks</button>
          </div>
        </div>

        <div class="stats-grid four-up">
          <div class="card stat"><strong class="stat-primary">{todayTasks.length}</strong><span>Due today</span></div>
          <div class="card stat"><strong class="stat-warning">{pendingSuppliers.length}</strong><span>Pending suppliers</span></div>
          <div class="card stat"><strong class="stat-danger">{budgetWarnings.length}</strong><span>Budget warnings</span></div>
          <div class="card stat"><strong>{data.changes.length}</strong><span>Logged changes</span></div>
        </div>
      </section>

      {#if currentProject}
      <section class="grid four-up charts-grid">
        <div class="card chart-card">
          <div class="section-head"><h3>Budget by Category</h3></div>
          <div class="chart-container">
            <canvas bind:this={budgetChartCanvas}></canvas>
          </div>
          {#if budgetByCategory.length === 0}
            <p class="muted center">No budget data</p>
          {/if}
        </div>

        <div class="card chart-card">
          <div class="section-head"><h3>Task Status</h3></div>
          <div class="chart-container">
            <canvas bind:this={taskChartCanvas}></canvas>
          </div>
        </div>

        <div class="card chart-card">
          <div class="section-head"><h3>Crew Confirmations</h3></div>
          <div class="chart-container">
            <canvas bind:this={crewChartCanvas}></canvas>
          </div>
        </div>

        <div class="card chart-card">
          <div class="section-head"><h3>Supplier Status</h3></div>
          <div class="chart-container">
            <canvas bind:this={supplierChartCanvas}></canvas>
          </div>
        </div>
      </section>
      {/if}

      <section class="grid two-up">
        <div class="card">
          <div class="section-head"><h3>Active projects</h3><button class="secondary" on:click={() => activeView = 'Projects'}>See all</button></div>
          <div class="stack-list">
            {#each activeProjects.slice(0, 4) as project}
              <button class="list-row" on:click={() => jumpToProject(project.id, 'Projects')}>
                <div>
                  <strong>{project.name}</strong>
                  <p>{project.productionCompany} · {project.baseLocation}</p>
                </div>
                <span class={`badge ${statusTone(project.status)}`}>{project.status}</span>
              </button>
            {/each}
            {#if activeProjects.length === 0}
              <p class="muted">No active projects</p>
            {/if}
          </div>
        </div>

        <div class="card">
          <div class="section-head"><h3>Urgent tasks</h3><button class="secondary" on:click={() => activeView = 'Tasks'}>Task board</button></div>
          <div class="stack-list">
            {#if urgentTasks.length}
              {#each urgentTasks.slice(0, 4) as task}
                <div class="list-row static">
                  <div>
                    <strong>{task.title}</strong>
                    <p>{projects.find((item) => item.id === task.projectId)?.name || 'Unknown project'} · {task.deadlineDate}</p>
                  </div>
                  <span class={`badge ${statusTone(task.priority)}`}>{task.priority}</span>
                </div>
              {/each}
            {:else}
              <p class="muted">No urgent tasks right now.</p>
            {/if}
          </div>
        </div>
      </section>

      <section class="grid two-up">
        <div class="card">
          <div class="section-head"><h3>Pending supplier actions</h3></div>
          {#each pendingSuppliers.slice(0, 4) as supplier}
            <div class="list-row static">
              <div>
                <strong>{supplier.supplierName}</strong>
                <p>{supplier.category} · {projects.find((item) => item.id === supplier.projectId)?.name}</p>
              </div>
              <span class={`badge ${statusTone(supplier.bookingStatus)}`}>{supplier.bookingStatus}</span>
            </div>
          {/each}
          {#if pendingSuppliers.length === 0}
            <p class="muted">No pending suppliers</p>
          {/if}
        </div>

        <div class="card">
          <div class="section-head"><h3>Recent changes</h3></div>
          {#each data.changes.slice(0, 4) as change}
            <div class="timeline-row">
              <span class="timeline-dot"></span>
              <div>
                <strong>{change.changeType}</strong>
                <p>{change.whatChanged}</p>
                <small>{formatDate(change.timestamp)} · {projects.find((item) => item.id === change.projectId)?.name}</small>
              </div>
            </div>
          {/each}
          {#if data.changes.length === 0}
            <p class="muted">No changes logged</p>
          {/if}
        </div>
      </section>
    {/if}

    {#if activeView === 'Projects'}
      <section class="card">
        <div class="section-head wrap">
          <div>
            <h3>Projects</h3>
            <p class="muted">Select a production to manage crew, suppliers, tasks, budget, and live shoot day updates.</p>
          </div>
          <div class="inline-actions">
            <select bind:value={projectFilter}>
              <option value="all">All statuses</option>
              {#each projectStatuses as status}<option value={status}>{status}</option>{/each}
            </select>
            <button on:click={() => openProjectForm()}>New Project</button>
          </div>
        </div>

        <div class="project-grid">
          <div class="project-list">
            {#each filteredProjects as project}
              <button class:active-row={selectedProjectId === project.id} class="project-item" on:click={() => selectedProjectId = project.id}>
                <div>
                  <strong>{project.name}</strong>
                  <p>{project.client || project.productionCompany}</p>
                  <small>{formatDate(project.startDate)} to {formatDate(project.endDate)}</small>
                </div>
                <span class={`badge ${statusTone(project.status)}`}>{project.status}</span>
              </button>
            {/each}
          </div>

          {#if currentProject}
            <div class="project-detail">
              <div class="card nested">
                <div class="section-head"><h3>{currentProject.name}</h3><div class="inline-actions"><button class="secondary" on:click={() => openProjectForm(currentProject)}>Edit</button><button class="danger ghost" on:click={() => removeItem('projects', currentProject.id)}>Delete</button></div></div>
                <div class="detail-grid">
                  <div><label>Client</label><strong>{currentProject.client || 'Not set'}</strong></div>
                  <div><label>Production company</label><strong>{currentProject.productionCompany || 'Not set'}</strong></div>
                  <div><label>Producer</label><strong>{currentProject.producer || 'Not set'}</strong></div>
                  <div><label>PM</label><strong>{currentProject.pm || 'Not set'}</strong></div>
                  <div><label>Base location</label><strong>{currentProject.baseLocation || 'Not set'}</strong></div>
                  <div><label>Status</label><strong>{currentProject.status}</strong></div>
                </div>
                <p>{currentProject.notes || 'No project notes yet.'}</p>
              </div>

              <div class="grid two-up tight">
                <div class="card nested">
                  <div class="section-head"><h3>Crew</h3><button on:click={() => openCrewForm()}>Add</button></div>
                  {#each projectCrew.slice(0, 5) as crew}
                    <div class="list-row static">
                      <div><strong>{crew.fullName}</strong><p>{crew.role} · {crew.callTime || 'No call time'}</p></div>
                      <span class={`badge ${statusTone(crew.confirmationStatus)}`}>{crew.confirmationStatus}</span>
                    </div>
                  {/each}
                </div>
                <div class="card nested">
                  <div class="section-head"><h3>Suppliers</h3><button on:click={() => openSupplierForm()}>Add</button></div>
                  {#each projectSuppliers.slice(0, 5) as supplier}
                    <div class="list-row static">
                      <div><strong>{supplier.supplierName}</strong><p>{supplier.category}</p></div>
                      <span class={`badge ${statusTone(supplier.bookingStatus)}`}>{supplier.bookingStatus}</span>
                    </div>
                  {/each}
                </div>
              </div>

              <div class="grid two-up tight">
                <div class="card nested">
                  <div class="section-head"><h3>Tasks</h3><button on:click={() => openTaskForm()}>Add</button></div>
                  {#each projectTasks.slice(0, 5) as task}
                    <div class="list-row static">
                      <div><strong>{task.title}</strong><p>{task.owner || 'Unassigned'} · {task.deadlineDate}</p></div>
                      <span class={`badge ${statusTone(task.completed ? 'completed' : task.priority)}`}>{task.completed ? 'done' : task.priority}</span>
                    </div>
                  {/each}
                </div>
                <div class="card nested">
                  <div class="section-head"><h3>Shoot days</h3><button on:click={() => openShootDayForm()}>Add</button></div>
                  {#each projectShootDays as shootDay}
                    <button class:active-row={dashboardShootDayId === shootDay.id} class="list-row" on:click={() => { dashboardShootDayId = shootDay.id; activeView = 'Home'; }}>
                      <div><strong>{shootDay.dayNumber || 'Shoot day'}</strong><p>{shootDay.location}</p></div>
                      <span class={`badge ${statusTone(shootDay.status)}`}>{shootDay.status}</span>
                    </button>
                  {/each}
                </div>
              </div>
            </div>
          {/if}
        </div>
      </section>

      {#if currentProject}
        <section class="grid two-up">
          <div class="card">
            <div class="section-head"><h3>Crew directory</h3><button on:click={() => openCrewForm()}>New crew</button></div>
            {#each projectCrew as crew}
              <div class="list-row static vertical-gap">
                <div>
                  <strong>{crew.fullName}</strong>
                  <p>{crew.role} · {crew.department}</p>
                  <small>{crew.phone} · {crew.email}</small>
                </div>
                <div class="inline-actions">
                  <span class={`badge ${statusTone(crew.confirmationStatus)}`}>{crew.confirmationStatus}</span>
                  <button class="secondary small" on:click={() => openCrewForm(crew)}>Edit</button>
                  <button class="danger ghost small" on:click={() => removeItem('crew', crew.id)}>Delete</button>
                </div>
              </div>
            {/each}
          </div>

          <div class="card">
            <div class="section-head"><h3>Supplier tracker</h3><button on:click={() => openSupplierForm()}>New supplier</button></div>
            {#each projectSuppliers as supplier}
              <div class="list-row static vertical-gap">
                <div>
                  <strong>{supplier.supplierName}</strong>
                  <p>{supplier.serviceDescription}</p>
                  <small>{supplier.contactPerson} · {supplier.dueDate}</small>
                </div>
                <div class="inline-actions">
                  <span class={`badge ${statusTone(supplier.bookingStatus)}`}>{supplier.bookingStatus}</span>
                  <button class="secondary small" on:click={() => openSupplierForm(supplier)}>Edit</button>
                  <button class="danger ghost small" on:click={() => removeItem('suppliers', supplier.id)}>Delete</button>
                </div>
              </div>
            {/each}
          </div>
        </section>
      {/if}
    {/if}

    {#if activeView === 'Tasks' && currentProject}
      <section class="grid two-up">
        <div class="card">
          <div class="section-head wrap">
            <div><h3>Task tracker</h3><p class="muted">Track prep, shoot day, wrap, and post-wrap admin work.</p></div>
            <div class="inline-actions"><select bind:value={taskFilter}><option value="open">Open</option><option value="all">All</option><option value="urgent">Urgent</option><option value="overdue">Overdue</option><option value="done">Done</option></select><button on:click={() => openTaskForm()}>New task</button></div>
          </div>
          {#each filteredTasks as task}
            <div class="list-row static vertical-gap">
              <div>
                <strong>{task.title}</strong>
                <p>{task.description}</p>
                <small>{task.taskGroup} · {task.owner || 'Unassigned'} · {task.deadlineDate} {task.deadlineTime}</small>
              </div>
              <div class="inline-actions">
                <span class={`badge ${statusTone(task.completed ? 'completed' : task.priority)}`}>{task.completed ? 'completed' : task.priority}</span>
                <button class="secondary small" on:click={() => toggleTaskComplete(task.id)}>{task.completed ? 'Reopen' : 'Complete'}</button>
                <button class="secondary small" on:click={() => openTaskForm(task)}>Edit</button>
                <button class="danger ghost small" on:click={() => removeItem('tasks', task.id)}>Delete</button>
              </div>
            </div>
          {/each}
        </div>

        <div class="card">
          <div class="section-head"><h3>Shoot day dashboard</h3><div class="inline-actions"><select bind:value={dashboardShootDayId}>{#each projectShootDays as day}<option value={day.id}>{day.dayNumber || day.date}</option>{/each}</select><button on:click={openNoteForm}>Log note</button></div></div>
          {#if currentShootDay}
            <div class="detail-grid">
              <div><label>Date</label><strong>{formatDate(currentShootDay.date)}</strong></div>
              <div><label>Location</label><strong>{currentShootDay.location}</strong></div>
              <div><label>First call</label><strong>{currentShootDay.firstCall || 'Not set'}</strong></div>
              <div><label>Weather</label><strong>{currentShootDay.weatherNote || 'Not set'}</strong></div>
              <div><label>Catering</label><strong>{currentShootDay.cateringStatus}</strong></div>
              <div><label>Transport</label><strong>{currentShootDay.transportStatus}</strong></div>
            </div>
            <p>{currentShootDay.riskNotes || 'No key risks logged yet.'}</p>
            <div class="note-list">
              {#each dayNotes as note}
                <div class="timeline-row"><span class={`timeline-dot ${statusTone(note.noteType)}`}></span><div><strong>{note.noteType}</strong><p>{note.content}</p><small>{note.author} · {new Date(note.createdAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}</small></div></div>
              {/each}
            </div>
          {:else}
            <p class="muted">Add a shoot day to start using the dashboard.</p>
          {/if}
        </div>
      </section>

      <section class="card">
        <div class="section-head"><h3>Change log</h3><button on:click={openChangeForm}>Add change</button></div>
        {#each projectChanges as change}
          <div class="timeline-row">
            <span class={`timeline-dot ${statusTone(change.communicated)}`}></span>
            <div class="grow">
              <strong>{change.changeType}</strong>
              <p>{change.whatChanged}</p>
              <small>{change.changedBy} · {new Date(change.timestamp).toLocaleString('en-GB')}</small>
            </div>
            <span class={`badge ${statusTone(change.communicated)}`}>{change.communicated === 'yes' ? 'communicated' : 'not sent'}</span>
          </div>
        {/each}
      </section>
    {/if}

    {#if activeView === 'Budget' && currentProject}
      <section class="grid two-up">
        <div class="card">
          <div class="section-head"><h3>Budget tracker</h3><button on:click={() => openBudgetForm()}>New cost line</button></div>
          <div class="stats-grid budget">
            <div class="card stat nested"><strong>{formatCurrency(totals.estimated)}</strong><span>Estimated</span></div>
            <div class="card stat nested"><strong>{formatCurrency(totals.actual)}</strong><span>Actual</span></div>
            <div class="card stat nested"><strong>{formatCurrency(totals.pending)}</strong><span>Pending</span></div>
            <div class="card stat nested"><strong class:danger-text={totals.variance > 0}>{formatCurrency(totals.variance)}</strong><span>Variance</span></div>
          </div>
          {#each projectBudget as item}
            <div class="list-row static vertical-gap">
              <div>
                <strong>{item.lineItem}</strong>
                <p>{item.category}</p>
                <small>Est {formatCurrency(item.estimated)} · Act {formatCurrency(item.actual)} · Pending {formatCurrency(item.pending)}</small>
              </div>
              <div class="inline-actions">
                <span class={`badge ${statusTone(item.status === 'needs review' ? 'issue' : item.status)}`}>{item.status}</span>
                <button class="secondary small" on:click={() => openBudgetForm(item)}>Edit</button>
                <button class="danger ghost small" on:click={() => removeItem('budgetItems', item.id)}>Delete</button>
              </div>
            </div>
          {/each}
        </div>

        <div class="card">
          <div class="section-head"><h3>Budget warnings</h3></div>
          {#if projectBudget.filter((item) => Number(item.actual) + Number(item.pending) > Number(item.estimated)).length}
            {#each projectBudget.filter((item) => Number(item.actual) + Number(item.pending) > Number(item.estimated)) as item}
              <div class="list-row static">
                <div><strong>{item.lineItem}</strong><p>{item.category}</p></div>
                <span class="badge bad">{formatCurrency(Number(item.actual) + Number(item.pending) - Number(item.estimated))} over</span>
              </div>
            {/each}
          {:else}
            <p class="muted">No budget lines are over forecast right now.</p>
          {/if}

          <div class="section-head with-space"><h3>Category snapshot</h3></div>
          {#each budgetCategories as category}
            {#if projectBudget.some((item) => item.category === category)}
              <div class="list-row static">
                <div><strong>{category}</strong></div>
                <span>{formatCurrency(projectBudget.filter((item) => item.category === category).reduce((sum, item) => sum + Number(item.actual || 0) + Number(item.pending || 0), 0))}</span>
              </div>
            {/if}
          {/each}
        </div>
      </section>
    {/if}

    {#if activeView === 'Settings'}
      <section class="grid two-up">
        <div class="card">
          <div class="section-head"><h3>Backup and restore</h3></div>
          <p>PM Central is local-first in this version. Your data lives in the browser until you export it.</p>
          <div class="inline-actions wrap-actions">
            <button on:click={exportData}>Export JSON backup</button>
            <label class="file-input">
              Import JSON
              <input type="file" accept="application/json" on:change={importData} />
            </label>
            <button class="danger" on:click={resetDemo}>Reset starter demo</button>
          </div>
        </div>

        <div class="card">
          <div class="section-head"><h3>How this MVP works</h3></div>
          <ul class="notes-list">
            <li>Svelte non-Kit app, ready for GitHub Pages or Cloudflare Pages.</li>
            <li>Installable PWA with offline shell caching.</li>
            <li>Local-first project, crew, supplier, task, budget, shoot day, and change tracking.</li>
            <li>JSON export and import for backups and transfer.</li>
            <li>Built as an MVP foundation for later IndexedDB or sync upgrades.</li>
          </ul>
        </div>
      </section>
    {/if}
  </main>
</div>

{#if showProjectForm}
  <div class="modal-backdrop" on:click={() => showProjectForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>{projectForm.id ? 'Edit project' : 'New project'}</h3><button class="ghost" on:click={() => showProjectForm = false}>Close</button></div>
    <div class="form-grid">
      <input bind:value={projectForm.name} placeholder="Project name" />
      <input bind:value={projectForm.client} placeholder="Client" />
      <input bind:value={projectForm.productionCompany} placeholder="Production company" />
      <input bind:value={projectForm.projectType} placeholder="Project type" />
      <input bind:value={projectForm.producer} placeholder="Producer" />
      <input bind:value={projectForm.pm} placeholder="PM" />
      <input bind:value={projectForm.lineProducer} placeholder="Line producer" />
      <input bind:value={projectForm.baseLocation} placeholder="Base location" />
      <label>Prep start<input type="date" bind:value={projectForm.prepStartDate} /></label>
      <label>Shoot start<input type="date" bind:value={projectForm.startDate} /></label>
      <label>Shoot end<input type="date" bind:value={projectForm.endDate} /></label>
      <label>Wrap date<input type="date" bind:value={projectForm.wrapDate} /></label>
      <select bind:value={projectForm.status}>{#each projectStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <textarea bind:value={projectForm.notes} rows="4" placeholder="Project notes"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showProjectForm = false}>Cancel</button><button on:click={saveProject}>Save project</button></div>
  </div>
{/if}

{#if showCrewForm}
  <div class="modal-backdrop" on:click={() => showCrewForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>{crewForm.id ? 'Edit crew' : 'New crew'}</h3><button class="ghost" on:click={() => showCrewForm = false}>Close</button></div>
    <div class="form-grid">
      <input bind:value={crewForm.fullName} placeholder="Full name" />
      <input bind:value={crewForm.role} placeholder="Role" />
      <input bind:value={crewForm.department} placeholder="Department" />
      <input bind:value={crewForm.phone} placeholder="Phone" />
      <input bind:value={crewForm.email} placeholder="Email" />
      <input bind:value={crewForm.callTime} placeholder="Call time" />
      <input bind:value={crewForm.wrapTime} placeholder="Wrap time" />
      <select bind:value={crewForm.confirmationStatus}>{#each crewStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <select bind:value={crewForm.travelStatus}>{#each travelStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <select bind:value={crewForm.accommodationStatus}>{#each accommodationStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <input bind:value={crewForm.pickupRequired} placeholder="Pickup required" />
      <input bind:value={crewForm.emergencyContactName} placeholder="Emergency contact name" />
      <input bind:value={crewForm.emergencyContactPhone} placeholder="Emergency contact phone" />
      <input bind:value={crewForm.dietaryNote} placeholder="Dietary note" />
      <input bind:value={crewForm.accessNote} placeholder="Access note" />
      <input bind:value={crewForm.parkingNote} placeholder="Parking note" />
      <textarea bind:value={crewForm.notes} rows="4" placeholder="Notes"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showCrewForm = false}>Cancel</button><button on:click={saveCrew}>Save crew</button></div>
  </div>
{/if}

{#if showSupplierForm}
  <div class="modal-backdrop" on:click={() => showSupplierForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>{supplierForm.id ? 'Edit supplier' : 'New supplier'}</h3><button class="ghost" on:click={() => showSupplierForm = false}>Close</button></div>
    <div class="form-grid">
      <select bind:value={supplierForm.category}>{#each supplierCategories as category}<option value={category}>{category}</option>{/each}</select>
      <input bind:value={supplierForm.supplierName} placeholder="Supplier name" />
      <input bind:value={supplierForm.serviceDescription} placeholder="Service description" />
      <input bind:value={supplierForm.contactPerson} placeholder="Contact person" />
      <input bind:value={supplierForm.phone} placeholder="Phone" />
      <input bind:value={supplierForm.email} placeholder="Email" />
      <select bind:value={supplierForm.bookingStatus}>{#each bookingStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <select bind:value={supplierForm.paymentStatus}>{#each paymentStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <label>Due date<input type="date" bind:value={supplierForm.dueDate} /></label>
      <input bind:value={supplierForm.confirmationReference} placeholder="Confirmation reference" />
      <input type="number" bind:value={supplierForm.costEstimate} placeholder="Estimated" />
      <input type="number" bind:value={supplierForm.actualCost} placeholder="Actual" />
      <input bind:value={supplierForm.invoiceReceived} placeholder="Invoice received yes/no" />
      <input bind:value={supplierForm.invoicePaid} placeholder="Invoice paid yes/no" />
      <textarea bind:value={supplierForm.notes} rows="4" placeholder="Notes"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showSupplierForm = false}>Cancel</button><button on:click={saveSupplier}>Save supplier</button></div>
  </div>
{/if}

{#if showTaskForm}
  <div class="modal-backdrop" on:click={() => showTaskForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>{taskForm.id ? 'Edit task' : 'New task'}</h3><button class="ghost" on:click={() => showTaskForm = false}>Close</button></div>
    <div class="form-grid">
      <input bind:value={taskForm.title} placeholder="Title" />
      <input bind:value={taskForm.owner} placeholder="Owner" />
      <select bind:value={taskForm.taskGroup}>{#each taskGroups as group}<option value={group}>{group}</option>{/each}</select>
      <select bind:value={taskForm.priority}>{#each priorityOptions as option}<option value={option}>{option}</option>{/each}</select>
      <label>Deadline date<input type="date" bind:value={taskForm.deadlineDate} /></label>
      <input bind:value={taskForm.deadlineTime} placeholder="Deadline time" />
      <select bind:value={taskForm.linkedShootDayId}><option value="">No linked shoot day</option>{#each projectShootDays as day}<option value={day.id}>{day.dayNumber || day.date}</option>{/each}</select>
      <textarea bind:value={taskForm.description} rows="3" placeholder="Description"></textarea>
      <textarea bind:value={taskForm.notes} rows="3" placeholder="Notes"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showTaskForm = false}>Cancel</button><button on:click={saveTask}>Save task</button></div>
  </div>
{/if}

{#if showBudgetForm}
  <div class="modal-backdrop" on:click={() => showBudgetForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>{budgetForm.id ? 'Edit budget line' : 'New budget line'}</h3><button class="ghost" on:click={() => showBudgetForm = false}>Close</button></div>
    <div class="form-grid">
      <select bind:value={budgetForm.category}>{#each budgetCategories as category}<option value={category}>{category}</option>{/each}</select>
      <input bind:value={budgetForm.lineItem} placeholder="Line item" />
      <input type="number" bind:value={budgetForm.estimated} placeholder="Estimated" />
      <input type="number" bind:value={budgetForm.actual} placeholder="Actual" />
      <input type="number" bind:value={budgetForm.pending} placeholder="Pending" />
      <select bind:value={budgetForm.status}>{#each budgetStatuses as status}<option value={status}>{status}</option>{/each}</select>
      <textarea bind:value={budgetForm.notes} rows="4" placeholder="Notes"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showBudgetForm = false}>Cancel</button><button on:click={saveBudget}>Save line</button></div>
  </div>
{/if}

{#if showChangeForm}
  <div class="modal-backdrop" on:click={() => showChangeForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>Log change</h3><button class="ghost" on:click={() => showChangeForm = false}>Close</button></div>
    <div class="form-grid">
      <select bind:value={changeForm.changeType}>{#each changeTypes as type}<option value={type}>{type}</option>{/each}</select>
      <input bind:value={changeForm.changedBy} placeholder="Changed by" />
      <input bind:value={changeForm.affectedDepartment} placeholder="Affected department" />
      <input bind:value={changeForm.oldValue} placeholder="Old value" />
      <input bind:value={changeForm.newValue} placeholder="New value" />
      <input bind:value={changeForm.communicatedTo} placeholder="Communicated to" />
      <input bind:value={changeForm.communicated} placeholder="Communicated yes/no" />
      <textarea bind:value={changeForm.whatChanged} rows="3" placeholder="What changed"></textarea>
      <textarea bind:value={changeForm.note} rows="3" placeholder="Note"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showChangeForm = false}>Cancel</button><button on:click={saveChange}>Save change</button></div>
  </div>
{/if}

{#if showShootDayForm}
  <div class="modal-backdrop" on:click={() => showShootDayForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>{shootDayForm.id ? 'Edit shoot day' : 'New shoot day'}</h3><button class="ghost" on:click={() => showShootDayForm = false}>Close</button></div>
    <div class="form-grid">
      <input bind:value={shootDayForm.dayNumber} placeholder="Shoot day number" />
      <label>Date<input type="date" bind:value={shootDayForm.date} /></label>
      <input bind:value={shootDayForm.location} placeholder="Location" />
      <input bind:value={shootDayForm.address} placeholder="Address" />
      <input bind:value={shootDayForm.firstCall} placeholder="First call" />
      <input bind:value={shootDayForm.weatherNote} placeholder="Weather note" />
      <input bind:value={shootDayForm.parking} placeholder="Parking" />
      <input bind:value={shootDayForm.accessNotes} placeholder="Access notes" />
      <input bind:value={shootDayForm.transportStatus} placeholder="Transport status" />
      <input bind:value={shootDayForm.cateringStatus} placeholder="Catering status" />
      <input bind:value={shootDayForm.status} placeholder="Day status" />
      <textarea bind:value={shootDayForm.riskNotes} rows="4" placeholder="Key risks"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showShootDayForm = false}>Cancel</button><button on:click={saveShootDay}>Save shoot day</button></div>
  </div>
{/if}

{#if showNoteForm}
  <div class="modal-backdrop" on:click={() => showNoteForm = false}></div>
  <div class="modal">
    <div class="section-head"><h3>Running note</h3><button class="ghost" on:click={() => showNoteForm = false}>Close</button></div>
    <div class="form-grid">
      <select bind:value={noteForm.noteType}>{#each noteTypes as type}<option value={type}>{type}</option>{/each}</select>
      <input bind:value={noteForm.author} placeholder="Author" />
      <textarea bind:value={noteForm.content} rows="5" placeholder="What happened?"></textarea>
    </div>
    <div class="inline-actions end"><button class="secondary" on:click={() => showNoteForm = false}>Cancel</button><button on:click={saveNote}>Save note</button></div>
  </div>
{/if}

<style>
  :global(body) {
    margin: 0;
    font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    background: #071018;
    color: #ecf3f9;
  }

  :global(*) { box-sizing: border-box; }

  button, input, select, textarea {
    font: inherit;
  }

  button {
    border: 0;
    border-radius: 14px;
    background: #5dd39e;
    color: #071018;
    padding: 0.8rem 1rem;
    cursor: pointer;
    font-weight: 700;
  }

  button.secondary, .ghost {
    background: rgba(255, 255, 255, 0.08);
    color: #ecf3f9;
  }

  button.danger {
    background: #ff6b6b;
    color: #fff;
  }

  button.ghost.danger, .danger.ghost {
    background: rgba(255, 107, 107, 0.12);
    color: #ff9191;
  }

  button.small {
    padding: 0.55rem 0.75rem;
    border-radius: 10px;
    font-size: 0.85rem;
  }

  .app-shell {
    min-height: 100vh;
    display: grid;
    grid-template-columns: 280px 1fr;
  }

  .sidebar {
    padding: 1.4rem;
    border-right: 1px solid rgba(255,255,255,0.08);
    background: rgba(6, 12, 19, 0.92);
    position: sticky;
    top: 0;
    height: 100vh;
  }

  .brand {
    display: flex;
    gap: 0.85rem;
    align-items: center;
    margin-bottom: 1.4rem;
  }

  .brand-mark {
    width: 48px;
    height: 48px;
    border-radius: 16px;
    display: grid;
    place-items: center;
    font-weight: 800;
    background: linear-gradient(135deg, #5dd39e, #76e5ff);
    color: #071018;
  }

  h1, h2, h3, p {
    margin: 0;
  }

  .sidebar nav {
    display: grid;
    gap: 0.55rem;
    margin-bottom: 1rem;
  }

  .sidebar nav button {
    width: 100%;
    text-align: left;
    background: transparent;
    color: #b7c4d0;
    padding: 0.85rem 0.9rem;
  }

  .sidebar nav button.active {
    background: rgba(93, 211, 158, 0.16);
    color: #fff;
  }

  .content {
    padding: 1.4rem;
    display: grid;
    gap: 1rem;
  }

  .topbar {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    align-items: flex-start;
  }

  .topbar p, .muted, small {
    color: #9eb1c0;
  }

  .grid {
    display: grid;
    gap: 1rem;
  }

  .two-up {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .tight { gap: 0.8rem; }

  .card {
    border-radius: 24px;
    background: rgba(255, 255, 255, 0.05);
    border: 1px solid rgba(255,255,255,0.08);
    padding: 1.1rem;
    backdrop-filter: blur(10px);
  }

  .nested {
    background: rgba(255, 255, 255, 0.03);
  }

  .compact {
    display: grid;
    gap: 0.4rem;
  }

  .hero {
    display: flex;
    justify-content: space-between;
    align-items: end;
    gap: 1rem;
    min-height: 180px;
  }

  .eyebrow {
    display: inline-block;
    color: #76e5ff;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    font-size: 0.78rem;
    margin-bottom: 0.5rem;
  }

  .hero h3 {
    font-size: clamp(1.4rem, 2vw, 2.2rem);
    margin-bottom: 0.5rem;
  }

  .hero-actions, .inline-actions, .top-actions {
    display: flex;
    gap: 0.65rem;
    flex-wrap: wrap;
    align-items: center;
  }

  .section-head {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    align-items: center;
    margin-bottom: 0.9rem;
  }

  .section-head.wrap {
    align-items: start;
  }

  .stats-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }

  .stats-grid.four-up {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .stats-grid.budget {
    margin-bottom: 1rem;
  }

  .stat {
    display: grid;
    align-content: center;
    min-height: 110px;
    text-align: center;
  }

  .stat strong {
    font-size: 1.8rem;
  }

  .stat-primary { color: #5dd39e; }
  .stat-warning { color: #f4d35e; }
  .stat-danger { color: #ff6b6b; }

  .home-hero {
    background: linear-gradient(135deg, rgba(93, 211, 158, 0.15), rgba(118, 229, 255, 0.08));
    border: 1px solid rgba(93, 211, 158, 0.25);
  }

  .charts-grid {
    grid-template-columns: repeat(4, 1fr);
    gap: 1rem;
  }

  .chart-card {
    min-height: 280px;
  }

  .chart-container {
    height: 200px;
    position: relative;
  }

  .chart-container canvas {
    max-width: 100%;
  }

  .center {
    text-align: center;
  }

  .stack-list, .note-list {
    display: grid;
    gap: 0.65rem;
  }

  .list-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    padding: 0.85rem 0.95rem;
    border-radius: 16px;
    background: rgba(255, 255, 255, 0.04);
    border: 1px solid rgba(255,255,255,0.04);
    width: 100%;
    color: inherit;
    text-align: left;
  }

  .list-row.static {
    background: rgba(255,255,255,0.03);
  }

  .vertical-gap { align-items: flex-start; }

  .project-grid {
    display: grid;
    grid-template-columns: minmax(260px, 340px) 1fr;
    gap: 1rem;
  }

  .project-list {
    display: grid;
    gap: 0.7rem;
  }

  .project-item, .active-row {
    border-radius: 18px;
  }

  .active-row {
    outline: 1px solid rgba(118,229,255,0.5);
    background: rgba(118,229,255,0.09);
  }

  .project-detail {
    display: grid;
    gap: 1rem;
  }

  .detail-grid {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0.9rem;
    margin-bottom: 1rem;
  }

  label {
    color: #9eb1c0;
    font-size: 0.82rem;
    display: grid;
    gap: 0.35rem;
  }

  .badge {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    border-radius: 999px;
    padding: 0.45rem 0.75rem;
    font-size: 0.82rem;
    font-weight: 700;
    white-space: nowrap;
  }

  .badge.good { background: rgba(93,211,158,0.18); color: #96f0c5; }
  .badge.warn { background: rgba(244,211,94,0.18); color: #f6dd8a; }
  .badge.bad { background: rgba(255,107,107,0.16); color: #ff9797; }
  .badge.neutral { background: rgba(255,255,255,0.08); color: #dce5ec; }

  .timeline-row {
    display: flex;
    gap: 0.8rem;
    align-items: start;
    padding: 0.75rem 0;
    border-bottom: 1px solid rgba(255,255,255,0.05);
  }

  .timeline-dot {
    width: 10px;
    height: 10px;
    border-radius: 999px;
    background: #76e5ff;
    margin-top: 0.45rem;
    flex: 0 0 auto;
  }

  .timeline-dot.good { background: #5dd39e; }
  .timeline-dot.warn { background: #f4d35e; }
  .timeline-dot.bad { background: #ff6b6b; }

  .grow { flex: 1; }

  .with-space {
    margin-top: 1.4rem;
  }

  .notes-list {
    margin: 0;
    padding-left: 1.1rem;
    display: grid;
    gap: 0.65rem;
    color: #ced9e2;
  }

  .file-input {
    position: relative;
    overflow: hidden;
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    padding: 0.8rem 1rem;
    border-radius: 14px;
    background: rgba(255, 255, 255, 0.08);
    color: #ecf3f9;
    font-weight: 700;
    cursor: pointer;
  }

  .file-input input {
    position: absolute;
    inset: 0;
    opacity: 0;
    cursor: pointer;
  }

  input, select, textarea {
    width: 100%;
    padding: 0.85rem 0.95rem;
    border-radius: 14px;
    border: 1px solid rgba(255,255,255,0.08);
    background: rgba(255,255,255,0.05);
    color: #ecf3f9;
  }

  textarea {
    resize: vertical;
    min-height: 110px;
  }

  .modal-backdrop {
    position: fixed;
    inset: 0;
    background: rgba(0,0,0,0.55);
  }

  .modal {
    position: fixed;
    inset: 4vh 4vw;
    max-width: 920px;
    margin: auto;
    max-height: 92vh;
    overflow: auto;
    border-radius: 28px;
    background: #0e1720;
    border: 1px solid rgba(255,255,255,0.08);
    padding: 1.1rem;
    z-index: 10;
  }

  .form-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.85rem;
    margin-bottom: 1rem;
  }

  .form-grid textarea {
    grid-column: span 2;
  }

  .end {
    justify-content: flex-end;
  }

  .danger-text {
    color: #ff9191;
  }

  @media (max-width: 1100px) {
    .app-shell {
      grid-template-columns: 1fr;
    }

    .sidebar {
      position: static;
      height: auto;
      border-right: 0;
      border-bottom: 1px solid rgba(255,255,255,0.08);
    }

    .project-grid, .two-up, .detail-grid {
      grid-template-columns: 1fr;
    }
  }

  @media (max-width: 1100px) {
    .charts-grid {
      grid-template-columns: repeat(2, 1fr);
    }
  }

  @media (max-width: 720px) {
    .content, .sidebar {
      padding: 1rem;
    }

    .hero, .topbar, .section-head {
      flex-direction: column;
      align-items: stretch;
    }

    .form-grid {
      grid-template-columns: 1fr;
    }

    .form-grid textarea {
      grid-column: span 1;
    }

    .stats-grid {
      grid-template-columns: 1fr 1fr;
    }

    .stats-grid.four-up {
      grid-template-columns: repeat(2, 1fr);
    }

    .charts-grid {
      grid-template-columns: 1fr;
    }

    .list-row, .inline-actions {
      flex-wrap: wrap;
    }
  }
</style>
