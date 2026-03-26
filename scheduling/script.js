document.addEventListener('DOMContentLoaded', () => {
    let processes = [];

    // DOM Elements
    const pidInput = document.getElementById('pid');
    const atInput = document.getElementById('at');
    const btInput = document.getElementById('bt');
    const priorityInput = document.getElementById('priority');
    const algoSelect = document.getElementById('algo');

    const addBtn = document.getElementById('add-btn');
    const simulateBtn = document.getElementById('simulate-btn');
    const resetBtn = document.getElementById('reset-btn');

    const inputTableBody = document.querySelector('#input-table tbody');
    const priorityGroup = document.getElementById('priority-group');
    const thPriority = document.getElementById('th-priority');
    const priorityNote = document.getElementById('priority-note');

    const resultsSection = document.getElementById('results-section');
    const resultsTableBody = document.querySelector('#results-table tbody');
    const ganttChart = document.getElementById('gantt-chart');
    const avgTatEl = document.getElementById('avg-tat');
    const avgWtEl = document.getElementById('avg-wt');

    // Handle toggle of Priority fields
    algoSelect.addEventListener('change', (e) => {
        const isPriority = e.target.value === 'priority';
        priorityGroup.style.display = isPriority ? 'flex' : 'none';
        thPriority.style.display = isPriority ? 'table-cell' : 'none';
        priorityNote.style.display = isPriority ? 'block' : 'none';
        updateInputTable();
    });

    // Add Process Event
    addBtn.addEventListener('click', () => {
        const pid = pidInput.value.trim() || `P${processes.length + 1}`;
        const at = parseInt(atInput.value.trim());
        const bt = parseInt(btInput.value.trim());
        const priority = parseInt(priorityInput.value.trim());

        if (isNaN(at) || at < 0) {
            alert("Please enter a valid non-negative Arrival Time.");
            return;
        }
        if (isNaN(bt) || bt <= 0) {
            alert("Please enter a valid positive Burst Time.");
            return;
        }
        
        if (algoSelect.value === 'priority' && (isNaN(priority) || priority < 0)) {
            alert("Please enter a valid non-negative Priority value.");
            return;
        }

        processes.push({
            id: pid,
            at: at,
            bt: bt,
            priority: isNaN(priority) ? 0 : priority,
            origIndex: processes.length // Maintain stable sorting if needed
        });

        // Clear inputs after adding
        pidInput.value = '';
        atInput.value = '';
        btInput.value = '';
        priorityInput.value = '';
        pidInput.focus();

        updateInputTable();
    });

    // Reset Event
    resetBtn.addEventListener('click', () => {
        processes = [];
        updateInputTable();
        resultsSection.style.display = 'none';
        
        pidInput.value = '';
        atInput.value = '';
        btInput.value = '';
        priorityInput.value = '';
    });

    // Simulate Event
    simulateBtn.addEventListener('click', () => {
        if (processes.length === 0) {
            alert("Please add at least one process to simulate.");
            return;
        }

        let results = [];
        const algo = algoSelect.value;
        
        // Deep copy processes array for manipulation during simulation
        let procCopy = processes.map(p => ({...p}));

        if (algo === 'fcfs') {
            results = simulateFCFS(procCopy);
        } else if (algo === 'sjf') {
            results = simulateSJF(procCopy);
        } else if (algo === 'priority') {
            results = simulatePriority(procCopy);
        }

        renderResults(results);
    });

    // Update the initial input table displaying added processes
    function updateInputTable() {
        inputTableBody.innerHTML = '';
        const isPriority = algoSelect.value === 'priority';
        
        processes.forEach(p => {
            const tr = document.createElement('tr');
            let html = `
                <td>${p.id}</td>
                <td>${p.at}</td>
                <td>${p.bt}</td>
            `;
            if (isPriority) {
                html += `<td>${p.priority}</td>`;
            }
            tr.innerHTML = html;
            inputTableBody.appendChild(tr);
        });
    }

    // ==========================================
    // SCHEDULING ALGORITHMS
    // ==========================================

    // 1. First Come First Serve (FCFS)
    function simulateFCFS(procs) {
        // Sort by arrival time, then by insertion order to maintain stability
        procs.sort((a, b) => {
            if (a.at === b.at) return a.origIndex - b.origIndex;
            return a.at - b.at;
        });

        let currentCT = 0;
        let results = [];

        procs.forEach(p => {
            if (currentCT < p.at) {
                currentCT = p.at; // CPU idle time
            }
            let startTime = currentCT;
            currentCT += p.bt; // Execution
            
            results.push({
                id: p.id,
                at: p.at,
                bt: p.bt,
                priority: p.priority,
                startTime: startTime,
                ct: currentCT,
                tat: currentCT - p.at, // Turnaround Time
                wt: (currentCT - p.at) - p.bt // Waiting Time
            });
        });
        
        return results;
    }

    // 2. Shortest Job First (SJF) - Non-Preemptive
    function simulateSJF(procs) {
        let currentCT = 0;
        let completed = 0;
        let results = [];
        let n = procs.length;
        let isCompleted = new Array(n).fill(false);

        while (completed < n) {
            let idx = -1;
            let minBt = Infinity;
            let earliestArrival = Infinity;

            // Find the process with least Burst Time among those arrived
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i] && procs[i].at <= currentCT) {
                    if (procs[i].bt < minBt) {
                        minBt = procs[i].bt;
                        idx = i;
                    } else if (procs[i].bt === minBt) {
                        // Tie breaker: arrive earlier
                        if (procs[i].at < procs[idx].at) {
                            idx = i;
                        } 
                    }
                } else if (!isCompleted[i]) {
                    // Find next earliest arrival if CPU is idle
                    if (procs[i].at < earliestArrival) {
                        earliestArrival = procs[i].at;
                    }
                }
            }

            if (idx !== -1) {
                let p = procs[idx];
                let startTime = currentCT;
                currentCT += p.bt; // Execute process
                isCompleted[idx] = true;
                completed++;

                results.push({
                    id: p.id,
                    at: p.at,
                    bt: p.bt,
                    priority: p.priority,
                    startTime: startTime,
                    ct: currentCT,
                    tat: currentCT - p.at,
                    wt: (currentCT - p.at) - p.bt
                });
            } else {
                // No process available, fast-forward time to next arrival
                currentCT = earliestArrival;
            }
        }
        return results;
    }

    // 3. Priority Scheduling - Non-Preemptive
    // (Lower number = Higher Priority)
    function simulatePriority(procs) {
        let currentCT = 0;
        let completed = 0;
        let results = [];
        let n = procs.length;
        let isCompleted = new Array(n).fill(false);

        while (completed < n) {
            let idx = -1;
            let highestPriority = Infinity; // Lower number
            let earliestArrival = Infinity;

            // Find the process with highest priority among those arrived
            for (let i = 0; i < n; i++) {
                if (!isCompleted[i] && procs[i].at <= currentCT) {
                    if (procs[i].priority < highestPriority) {
                        highestPriority = procs[i].priority;
                        idx = i;
                    } else if (procs[i].priority === highestPriority) {
                         // Tie breaker: arrive earlier
                        if (idx !== -1 && procs[i].at < procs[idx].at) {
                            idx = i;
                        } else if (idx === -1) {
                            idx = i;
                        }
                    }
                } else if (!isCompleted[i]) {
                    if (procs[i].at < earliestArrival) {
                        earliestArrival = procs[i].at;
                    }
                }
            }

            if (idx !== -1) {
                let p = procs[idx];
                let startTime = currentCT;
                currentCT += p.bt; // Execute process
                isCompleted[idx] = true;
                completed++;

                results.push({
                    id: p.id,
                    at: p.at,
                    bt: p.bt,
                    priority: p.priority,
                    startTime: startTime,
                    ct: currentCT,
                    tat: currentCT - p.at,
                    wt: (currentCT - p.at) - p.bt
                });
            } else {
                // CPU Idle
                currentCT = earliestArrival;
            }
        }
        return results;
    }

    // ==========================================
    // RENDER OUTPUTS
    // ==========================================

    function renderResults(results) {
        resultsSection.style.display = 'block';
        
        // Clear previous results
        resultsTableBody.innerHTML = '';
        ganttChart.innerHTML = '';

        let totalTat = 0;
        let totalWt = 0;
        
        let previousCT = 0;

        results.forEach((res, index) => {
            // Handle CPU Idle time in Gantt Chart
            if (res.startTime > previousCT) {
                const idleBlock = document.createElement('div');
                idleBlock.className = 'gantt-block';
                idleBlock.style.backgroundColor = '#ecf0f1'; // Gray for idle
                idleBlock.style.color = '#7f8c8d';
                
                // Flex based scaling. Minimum width 40px keeps it visible.
                idleBlock.style.flex = (res.startTime - previousCT);
                
                // Add start time only if it's the very first block (index 0 might have arrived > 0)
                let timeStartStr = previousCT === 0 ? `<span class="time-label time-start">${previousCT}</span>` : '';

                idleBlock.innerHTML = `
                    IDLE
                    ${timeStartStr}
                `;
                ganttChart.appendChild(idleBlock);
            }

            // 1. Populate Results Table
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>${res.id}</td>
                <td>${res.at}</td>
                <td>${res.bt}</td>
                <td>${res.ct}</td>
                <td>${res.tat}</td>
                <td>${res.wt}</td>
            `;
            resultsTableBody.appendChild(tr);

            // 2. Add block to Gantt chart
            const block = document.createElement('div');
            // cycle through a few CSS color classes (c-0 to c-9 defined in style.css)
            block.className = `gantt-block c-${index % 10}`;
            block.style.flex = res.bt; // Width relative to burst time
            
            let timeStartStr = '';
            if (previousCT === res.startTime && index === 0) {
                timeStartStr = `<span class="time-label time-start">${res.startTime}</span>`;
            } else if (res.startTime > previousCT) {
                timeStartStr = `<span class="time-label time-start">${res.startTime}</span>`;
            }

            block.innerHTML = `
                ${res.id}
                ${timeStartStr}
                <span class="time-label time-end">${res.ct}</span>
            `;
            ganttChart.appendChild(block);

            // Update tracking vars
            previousCT = res.ct;
            totalTat += res.tat;
            totalWt += res.wt;
        });

        // 3. Update Metrics
        avgTatEl.textContent = (totalTat / results.length).toFixed(2);
        avgWtEl.textContent = (totalWt / results.length).toFixed(2);
        
        // Smooth scroll down to Results Section
        resultsSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
});
