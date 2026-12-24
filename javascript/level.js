const animated = {0: 20, 9:5}

class LevelController{
    constructor(canvas, tileset, gameController){
        this.game = gameController;
        this.tileset = new Image();
        this.tileset.src = tileset;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.entities = [];
        this.button_pressed = false;
        this.t = 0;
        this.needs_update = new Set();
        this.always_update = new Set();
        this.won = false;
        //this.load_level(sample_level);
        this.setup_listeners();
    }

    setup_listeners(){
        this.canvas.addEventListener("pointerdown", (e)=>{
            if (this.running){
                this.button_pressed = true;
                e.preventDefault();
            }
        });
        this.canvas.addEventListener("pointerup", (e)=>{
            if (this.running){
                this.button_pressed = false;
                e.preventDefault();
            }
        });
        this.canvas.ontouch = (e)=>e.preventDefault();
        window.addEventListener("keydown", (e)=>{
            if (this.running && e.key == " "){
                this.button_pressed = true;
            }
        });
        window.addEventListener("keyup", (e)=>{
            if (this.running && e.key == " "){
                this.button_pressed = false;
            }
        });
    }

    isPressed(){
        return this.button_pressed;
    }

    start(){
        this.won = false;
        for (const ent of this.entities){
            ent.reset();
        }
        this.full_redraw();
        this.t = 0;
        this.running = true;// window.setInterval(()=>{this.tick()}, 30);
    }

    stop(){
        //if (this.running) window.clearInterval(this.running);
        this.running = false;
        this.button_pressed = false;
    }

    
    load_level(level_obj, mech){
        this.data = level_obj;
        this.canvas.width = level_obj.cols*32;
        this.canvas.height = level_obj.rows*32;
        this.canvas.style.setProperty("--ratio", level_obj.cols/level_obj.rows);
        this.always_update.clear();
        for (let r=0; r<this.data.rows; ++r){for (let c=0; c<this.data.cols; ++c){
            if (this.data.tiles[r][c] in animated) this.always_update.add([r, c]);
        }}

        this.needs_update.clear();

        this.mech = mech;
        mech.set_level(this);
        this.entities = [mech];


        this.full_redraw();
        this.stop();
    }

    schedule_redraw(row, col){
        this.needs_update.add([row, col]);
    }

    draw_tile(r, c){
        let tile_i = this.data.tiles[r][c];
        let shape_i = (this.data.shapes[r][c] + (tile_i in animated ? Math.trunc(this.t/animated[tile_i]) : 0)) % 4
        this.ctx.drawImage(this.tileset,
            shape_i*32, tile_i*32, 32, 32,
            c*32, r*32, 32, 32);

    }
    
    full_redraw(){
        for (let r=0; r<this.data.rows; ++r){
            for (let c=0; c<this.data.cols; ++c){
                this.draw_tile(r,c)
            }
        }
        this.needs_update.clear();
        this.draw();
    }

    draw(){
        let r,c;
        for ([r, c] of this.needs_update.union(this.always_update)){
            if (r<0 || r>=this.data.rows ||
                c<0 || c>=this.data.cols) continue;
            this.draw_tile(r, c)
        }
        for (let ent of this.entities){
            ent.draw();
        }
    }

    tick(){
        for (let ent of this.entities){
            ent.tick();
        }
        this.draw();
        ++this.t;
    }
    
    get_start_pos(){
        return this.data.start;
    }
    
    solid_status(row, col){
        if (row<0 || row>=this.data.rows ||
            col<0 || col>=this.data.cols) return 1;
        return this.data.solid[row][col];
    }

    win(){
        if (!this.won){
            this.won = true;
            this.game.win_level();
        }
    }
    
    lose(){
        this.stop();
        this.ctx.textAlign = "center"
        this.ctx.fillStyle = "red";
        this.ctx.font = "35px CHNOPixel";
        this.ctx.fillText("THE ROBOT BROKE", this.canvas.width/2, this.canvas.height/2);
        
    }
}