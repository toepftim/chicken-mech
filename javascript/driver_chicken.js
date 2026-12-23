class DriverChicken{
    constructor(level, canvas, sprites){
        this.sprites = new Image();
        this.sprites.src = sprites;
        this.level = level;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.t = 0;
    }

    draw(){
        let height = this.canvas.height > 128 ? 128 : this.canvas.height;
        let push = this.level.isPressed() ? 1 : 0;
        let blinktick = Math.trunc(this.t/10);
        let blink = blinktick%9 == 0 || blinktick%13 == 0 || blinktick%17 == 0 ? 1 : 0;
        this.ctx.drawImage(this.sprites,
            64*blink, 128*push, 64, height,
            0, 0, 64, height
        );
        ++this.t;
    }
}