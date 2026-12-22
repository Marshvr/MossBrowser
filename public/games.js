function getGameEmbedUrl(rawTitle) {
    const clean = String(rawTitle || "").replace(/\s*#\d+$/, "").trim().toLowerCase();
    const gh = ".github.io/";
    const slugMap = {
        "slope": "slope-game",
        "1v1.lol": "1v1lol-unblocked",
        "retro bowl": "retrobowl-unblocked",
        "subway surfers": "subwaysurfers-unblocked",
        "2048": "2048-unblocked",
        "flappy bird": "flappybird-unblocked",
        "drift hunters": "drifthunters-unblocked",
        "moto x3m": "motox3m-unblocked",
        "snake.io": "snakeio-unblocked",
        "krunker": "krunker-unblocked",
        "tetris": "tetris-unblocked",
        "basket random": "basketrandom-unblocked",
        "minesweeper": "minesweeper-unblocked",
        "breakout": "breakout-unblocked",
        "superhot": "superhot-unblocked",
        "run 3": "run3-unblocked",
        "geometry dash": "geometrydash-unblocked",
        "cookie clicker": "cookieclicker-unblocked",
        "bitlife": "bitlife-unblocked",
        "among us": "amongus-unblocked",
        "tunnel rush": "tunnelrush-unblocked",
        "snow rider 3d": "snowrider3d-unblocked",
        "stickman hook": "stickmanhook-unblocked",
        "happy wheels": "happywheels-unblocked",
        "paper.io 2": "paperio2-unblocked",
        "hole.io": "holeio-unblocked",
        "temple run 2": "templerun2-unblocked",
        "crossy road": "crossyroad-unblocked",
        "jetpack joyride": "jetpackjoyride-unblocked",
        "fruit ninja": "fruitninja-unblocked",
        "cut the rope": "cuttherope-unblocked",
        "angry birds": "angrybirds-unblocked",
        "bad ice cream": "badicecream-unblocked",
        "fireboy and watergirl": "fireboyandwatergirl-unblocked",
        "vex 7": "vex7-unblocked",
        "ovo": "ovo-unblocked",
        "rooftop snipers": "rooftopsnipers-unblocked",
        "getaway shootout": "getawayshootout-unblocked",
        "soccer random": "soccerrandom-unblocked",
        "volley random": "volleyrandom-unblocked",
        "boxing random": "boxingrandom-unblocked",
        "drive mad": "drivemad-unblocked",
        "eggy car": "eggycar-unblocked",
        "hill climb racing": "hillclimbracing-unblocked",
        "madalin stunt cars": "madalinstuntcars-unblocked",
        "polytrack": "polytrack-unblocked",
        "cluster rush": "clusterrush-unblocked",
        "shell shockers": "shellshockers-unblocked",
        "zombsroyale": "zombsroyale-unblocked",
        "surviv.io": "survivio-unblocked",
        "agar.io": "agario-unblocked",
        "slither.io": "slitherio-unblocked",
        "diep.io": "diepio-unblocked",
        "wings.io": "wingsio-unblocked",
        "smash karts": "smashkarts-unblocked",
        "kart bros": "kartbros-unblocked",
        "time shooter 3": "timeshooter3-unblocked",
        "funny shooter 2": "funnyshooter2-unblocked",
        "pixel gun": "pixelgun-unblocked",
        "doom": "doom-unblocked",
        "quake": "quake-unblocked",
        "world's hardest game": "worldshardestgame-unblocked",
        "the impossible quiz": "theimpossiblequiz-unblocked",
        "wordle": "wordle-unblocked",
        "chess": "chess-unblocked",
        "checkers": "checkers-unblocked",
        "connect 4": "connect4-unblocked",
        "sudoku": "sudoku-unblocked",
        "hextris": "hextris-unblocked",
        "suika game": "suikagame-unblocked",
        "pac-man": "pacman-unblocked",
        "space invaders": "spaceinvaders-unblocked",
        "asteroids": "asteroids-unblocked",
        "galaga": "galaga-unblocked",
        "pong": "pong-unblocked",
        "frogger": "frogger-unblocked"
    };

    if (clean === "minecraft classic") {
        return ["https:", "", "classic.minecraft.net"].join("/") + "/";
    }
    const slug = slugMap[clean] || (clean.replace(/[^a-z0-9]+/g, "") + "-unblocked");
    return "https://" + slug + gh + "file/";
}

function launchLocalHtmlGame(iframe, title, category) {
    const targetUrl = getGameEmbedUrl(title);
    iframe.removeAttribute("srcdoc");
    if (typeof scramjetController !== "undefined" && scramjetController && typeof bareMuxReady !== "undefined" && bareMuxReady) {
        iframe.src = scramjetController.encodeUrl(targetUrl);
    } else {
        iframe.src = targetUrl;
    }
}
