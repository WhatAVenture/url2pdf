const express = require('express');
const multer = require('multer');
const { spawnSync } = require('child_process');
const fs = require('fs');
const app = express();
const upload = multer({ dest: '/tmp/' });

app.post('/flatten', upload.single('pdf'), (req, res) => {
    const input = req.file.path;
    const output = input + '_flat.pdf';

    try {
        // Structural cleanup only. The PDF is not re-rendered (it used to go through pdftocairo,
        // which rewrote every page and font): Chrome already embeds real fonts once the page
        // uses static ones, and its output must stay readable by the worker's PDFsharp 1.32,
        // which cannot read object or cross-reference streams.
        const qpdfResult = spawnSync('qpdf', [
            '--linearize',
            '--object-streams=disable',
            '--normalize-content=n',
            '--min-version=1.4',
            input,
            output
        ], { stdio: 'pipe' });

        console.log('qpdf stderr:', qpdfResult.stderr?.toString());
        console.log('qpdf status:', qpdfResult.status);

        if (qpdfResult.status !== 0 && qpdfResult.status !== 3) {
            throw new Error('qpdf error: ' + qpdfResult.stderr?.toString());
        }

        res.setHeader('Content-Type', 'application/pdf');
        fs.createReadStream(output).pipe(res).on('finish', () => {
            [input, output].forEach(f => { try { fs.unlinkSync(f); } catch (_) {} });
        });
    } catch (e) {
        console.error(e);
        [input, output].forEach(f => { try { fs.unlinkSync(f); } catch (_) {} });
        res.status(500).send(e.message);
    }
});

// For the uptime monitor: up only if qpdf can actually run, not just Express.
app.get('/health', (req, res) => {
    const qpdf = spawnSync('qpdf', ['--version'], { stdio: 'pipe', timeout: 5000 });
    if (qpdf.status === 0) {
        res.send('ok');
    } else {
        res.status(503).send('qpdf unavailable');
    }
});

app.listen(3001, () => console.log('PDF cleanup service on 3001'));