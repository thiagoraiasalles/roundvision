const fs = require('fs');
const { DemoFile } = require('demofile');

async function processarDemo(caminhoArquivo) {

    console.log('');
    console.log('================================');
    console.log('ROUNDVISION ANALYZER');
    console.log('================================');

    const demo = new DemoFile();

    demo.on('start', () => {

        console.log('Mapa:', demo.header.mapName);

    });

    demo.on('end', () => {

        console.log('');
        console.log('Demo finalizada');
        console.log('================================');

    });

    const buffer = fs.readFileSync(caminhoArquivo);

    demo.parse(buffer);

}

module.exports = processarDemo;