class DriverChicken{
    constructor(level, canvas, sprites){
        this.sprites = new Image();
        this.sprites.src = sprites;
        this.level = level;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.t = 0;
        this.won = false;
        this.lost = false;
    }

    win(){
        this.t = 0;
        this.won = true;
    }

    lose(){
        console.log("driver accepts defeat")
        this.t = 0;
        this.lost = true;
    }

    reset(){
        this.won = false;
        this.lost = false;
    }

    draw(){
        let height = this.canvas.height > 128 ? 128 : this.canvas.height;
        let blinktick = Math.trunc(this.t/10);
        let blink = blinktick%23 == 0 || blinktick%13 == 0 || blinktick%17 == 0 ? 1 : 0;
        let sprite_i;
        if (this.won){
            let anim_t = Math.trunc(this.t/10);
            sprite_i = anim_t < 11 ? 2+anim_t : 2+11 + anim_t%2;
        }
        else if (this.lost){
            let anim_t = Math.trunc(this.t/15);
            sprite_i = anim_t < 6 ? 2+11+2+anim_t : 2+11+2+6 + anim_t%3;
        }
        else{
            sprite_i = this.level.isPressed() ? 1 : 0;
        }
        this.ctx.drawImage(this.sprites,
            64*blink, 128*sprite_i, 64, height,
            0, 0, 64, height
        );
        ++this.t;
    }
}