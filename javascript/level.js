

class LevelController{
    constructor(canvas, tileset){
        this.tileset = new Image();
        this.tileset.src = tileset;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.entities = [];
        this.button_pressed = false;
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
        this.full_redraw();
        this.running = window.setInterval(()=>{this.tick()}, 30);
    }

    stop(){
        if (this.running) window.clearInterval(this.running);
        this.running = null;
        this.button_pressed = false;
        for (let ent of this.entities){
            ent.reset();
        }    
        this.draw();
        this.ctx.globalAlpha = 0.5;
        this.ctx.fillStyle = "gray";
        this.ctx.fillRect(0,0,this.canvas.width,this.canvas.height);
        this.ctx.globalAlpha = 1.0;
    }

    
    load_level(level_obj, mech){
        this.data = level_obj;
        this.canvas.width = level_obj.cols*32;
        this.canvas.height = level_obj.rows*32;
        for (let r=0; r<level_obj.rows; ++r){
            for (let c=0; c<level_obj.cols; ++c){
                let tile_i = level_obj.tiles[r][c];
                this.ctx.drawImage(this.tileset,
                    0, tile_i*32, 32, 32,
                    c*32, r*32, 32, 32);
            }
        }
        this.needs_update = [];

        this.mech = mech;
        mech.set_level(this);
        this.entities = [mech];

        this.stop();
    }

    schedule_redraw(row, col){
        this.needs_update.push([row, col]);
    }
    
    full_redraw(){
        for (let r=0; r<this.data.rows; ++r){
            for (let c=0; c<this.data.cols; ++c){
                let tile_i = this.data.tiles[r][c];
                this.ctx.drawImage(this.tileset,
                    0, tile_i*32, 32, 32,
                    c*32, r*32, 32, 32);
            }
        }
        this.needs_update = [];
        this.draw();
    }

    draw(){
        let r,c;
        for ([r, c] of this.needs_update){
            if (r<0 || r>=this.data.rows ||
                c<0 || c>=this.data.cols) continue;
            let tile_i = this.data.tiles[r][c];
            this.ctx.drawImage(this.tileset,
                0, tile_i*32, 32, 32,
                c*32, r*32, 32, 32);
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
    }
    
    get_start_pos(){
        return this.data.start;
    }
    
    solid_status(row, col){
        //console.dir(this.data);
        if (row<0 || row>=this.data.rows ||
            col<0 || col>=this.data.cols) return 1;
        return this.data.solid[row][col];
    }
    
}