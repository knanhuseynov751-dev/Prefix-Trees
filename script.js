// AI-assisted JavaScript for slide navigation, live Trie SVG visualization, and quiz feedback

let currentSlide = 0;
const totalSlides = 8;

function showSection(index) {
    currentSlide = index;
    const slides = document.querySelectorAll('.slide');
    const navBtns = document.querySelectorAll('.nav-btn');

    slides.forEach((s, i) => {
        s.classList.toggle('active', i === index);
    });

    navBtns.forEach((b, i) => {
        b.classList.toggle('active', i === index);
    });

    document.getElementById('slideCounter').textContent = `Section ${index + 1} of ${totalSlides}`;
    document.getElementById('prevBtn').disabled = (index === 0);
    document.getElementById('nextBtn').disabled = (index === totalSlides - 1);
}

function changeSlide(step) {
    const next = currentSlide + step;
    if (next >= 0 && next < totalSlides) {
        showSection(next);
    }
}

// --- Interactive Trie Data Structure (Mirrors trie.py logic) ---
class TrieNodeJS {
    constructor(char = '') {
        this.char = char;
        this.children = {};
        this.isEndOfWord = false;
        this.id = Math.random().toString(36).substring(2, 9);
    }
}

class TrieJS {
    constructor() {
        this.root = new TrieNodeJS('ROOT');
        this.words = [];
    }

    insert(word) {
        word = word.toLowerCase().replace(/[^a-z]/g, '');
        if (!word || this.words.includes(word)) return false;

        let curr = this.root;
        for (const c of word) {
            if (!curr.children[c]) {
                curr.children[c] = new TrieNodeJS(c);
            }
            curr = curr.children[c];
        }
        curr.isEndOfWord = true;
        this.words.push(word);
        return true;
    }

    getTrace(prefix) {
        prefix = prefix.toLowerCase().replace(/[^a-z]/g, '');
        let curr = this.root;
        const activeNodeIds = new Set([this.root.id]);
        const activeEdgeIds = new Set();

        for (const c of prefix) {
            if (!curr.children[c]) {
                return { found: false, activeNodeIds, activeEdgeIds, suggestions: [] };
            }
            const nextNode = curr.children[c];
            activeEdgeIds.add(`${curr.id}-${nextNode.id}`);
            activeNodeIds.add(nextNode.id);
            curr = nextNode;
        }

        const suggestions = [];
        this._collectWords(curr, prefix, suggestions);
        return { found: true, activeNodeIds, activeEdgeIds, suggestions };
    }

    _collectWords(node, currentPrefix, results) {
        if (node.isEndOfWord) {
            results.push(currentPrefix);
        }
        const keys = Object.keys(node.children).sort();
        for (const k of keys) {
            this._collectWords(node.children[k], currentPrefix + k, results);
        }
    }
}

const demoTrie = new TrieJS();
["and", "ant", "art", "do", "dog", "dad", "data"].forEach(w => demoTrie.insert(w));

// --- SVG Tree Layout & Rendering ---
function renderTrie(prefix = '') {
    const svg = document.getElementById('trieSvg');
    svg.innerHTML = '';

    const trace = demoTrie.getTrace(prefix);
    const levelHeight = 68;
    const startY = 38;

    // Assign x-coordinates using leaf-counting layout
    function countLeaves(node) {
        const keys = Object.keys(node.children);
        if (keys.length === 0) return 1;
        let sum = 0;
        for (const k of keys) sum += countLeaves(node.children[k]);
        return sum;
    }

    const totalLeaves = countLeaves(demoTrie.root);
    const width = Math.max(760, totalLeaves * 75);
    svg.setAttribute('viewBox', `0 0 ${width} 360`);

    const positions = {};

    function assignCoords(node, depth, minX, maxX) {
        const x = (minX + maxX) / 2;
        const y = startY + depth * levelHeight;
        positions[node.id] = { x, y, node };

        const keys = Object.keys(node.children).sort();
        const total = countLeaves(node);
        let currMin = minX;

        for (const k of keys) {
            const child = node.children[k];
            const share = countLeaves(child) / total;
            const span = (maxX - minX) * share;
            assignCoords(child, depth + 1, currMin, currMin + span);
            currMin += span;
        }
    }

    assignCoords(demoTrie.root, 0, 30, width - 30);

    // Draw Edges first
    function drawEdges(node) {
        const p1 = positions[node.id];
        for (const k of Object.keys(node.children)) {
            const child = node.children[k];
            const p2 = positions[child.id];
            const edgeKey = `${node.id}-${child.id}`;
            const isHighlighted = trace.activeEdgeIds.has(edgeKey);

            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', p1.x);
            line.setAttribute('y1', p1.y);
            line.setAttribute('x2', p2.x);
            line.setAttribute('y2', p2.y);
            line.setAttribute('stroke', isHighlighted ? '#2563eb' : '#cbd5e1');
            line.setAttribute('stroke-width', isHighlighted ? '4' : '2');
            svg.appendChild(line);

            drawEdges(child);
        }
    }
    drawEdges(demoTrie.root);

    // Draw Nodes
    Object.values(positions).forEach(({ x, y, node }) => {
        const isHighlighted = trace.activeNodeIds.has(node.id);
        const isRoot = node.char === 'ROOT';

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
        circle.setAttribute('cx', x);
        circle.setAttribute('cy', y);
        circle.setAttribute('r', isRoot ? '22' : '18');
        circle.setAttribute('fill', isHighlighted ? '#2563eb' : (node.isEndOfWord ? '#ecfdf5' : '#ffffff'));
        circle.setAttribute('stroke', isHighlighted ? '#1d4ed8' : (node.isEndOfWord ? '#10b981' : '#64748b'));
        circle.setAttribute('stroke-width', node.isEndOfWord ? '3' : '2');
        svg.appendChild(circle);

        const text = document.createElementNS('http://www.w3.org/2000/svg', 'text');
        text.setAttribute('x', x);
        text.setAttribute('y', y + 5);
        text.setAttribute('text-anchor', 'middle');
        text.setAttribute('font-size', isRoot ? '11' : '14');
        text.setAttribute('font-weight', 'bold');
        text.setAttribute('fill', isHighlighted ? '#ffffff' : '#0f172a');
        text.textContent = isRoot ? 'ROOT' : (node.isEndOfWord ? `${node.char}*` : node.char);
        svg.appendChild(text);
    });

    // Update Suggestions & Status
    const listEl = document.getElementById('suggestionsList');
    const statusEl = document.getElementById('statusBar');
    listEl.innerHTML = '';

    if (!prefix) {
        statusEl.innerHTML = `Loaded words (<strong>*</strong> = End of Word): <strong>${demoTrie.words.join(', ')}</strong>`;
    } else if (!trace.found) {
        statusEl.innerHTML = `Prefix <code>"${prefix}"</code> not found in Trie (hit <code>None</code> pointer).`;
    } else {
        statusEl.innerHTML = `Traversed path <strong>ROOT &rarr; ${prefix.split('').join(' &rarr; ')}</strong> (${trace.suggestions.length} match(es) found)`;
    }

    if (trace.suggestions.length === 0) {
        listEl.innerHTML = '<span style="color:#64748b;">No matching words</span>';
    } else {
        trace.suggestions.forEach(w => {
            const span = document.createElement('span');
            span.className = 'word-tag' + (w === prefix.toLowerCase() ? ' exact' : '');
            span.textContent = w;
            listEl.appendChild(span);
        });
    }
}

document.getElementById('prefixInput').addEventListener('input', (e) => {
    renderTrie(e.target.value);
});

function resetDemo() {
    document.getElementById('prefixInput').value = '';
    renderTrie('');
}

function addWordToDemo() {
    const input = document.getElementById('newWordInput');
    const val = input.value.trim().toLowerCase();
    if (!val || !/^[a-z]+$/.test(val)) {
        alert('Please enter lowercase English letters only (a-z).');
        return;
    }
    demoTrie.insert(val);
    input.value = '';
    const currentPrefix = document.getElementById('prefixInput').value;
    renderTrie(currentPrefix);
}

// --- Self-Check Quiz ---
function checkQuiz() {
    const questions = document.querySelectorAll('.quiz-q');
    let score = 0;

    questions.forEach((q, idx) => {
        const correct = q.dataset.answer;
        const selected = q.querySelector(`input[name="q${idx + 1}"]:checked`);
        const fb = q.querySelector('.feedback');

        if (!selected) {
            fb.textContent = 'Please select an answer.';
            fb.style.color = '#d97706';
        } else if (selected.value === correct) {
            score++;
            fb.textContent = 'Correct!';
            fb.style.color = '#059669';
        } else {
            fb.textContent = 'Incorrect. Review the explanation in earlier sections.';
            fb.style.color = '#dc2626';
        }
    });

    document.getElementById('quizScore').textContent = `Your Score: ${score} / ${questions.length}`;
}

// Initial render
renderTrie('');