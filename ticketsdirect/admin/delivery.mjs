// Private renderer. Input is the current ticket read by PHP from the booking ledger.
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { definition } from './ticket-pdf.js';
const require=createRequire(import.meta.url);
const bundled=existsSync(new URL('./pdfmake.cjs',import.meta.url));
const pdfMake=require(bundled?'./pdfmake.cjs':'pdfmake/build/pdfmake.min.js');
pdfMake.addVirtualFileSystem(require(bundled?'./fonts.cjs':'pdfmake/build/vfs_fonts.js'));
const logo=readFileSync(new URL(bundled?'./logo-header.png':'../src/assets/brand/logo-header.png',import.meta.url));
const {ticket,origin}=JSON.parse(readFileSync(0,'utf8'));
const doc=definition(ticket,'data:image/png;base64,'+logo.toString('base64'),origin);
pdfMake.createPdf(doc).getBuffer(buffer=>process.stdout.write(buffer.toString('base64')));
