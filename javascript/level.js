

class LevelController{
    constructor(canvas, tileset){
        this.tileset = tileset;
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        //this.load_level(sample_level);
    }
    
    load_level(level_obj){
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
    }
    
    schedule_redraw(row, col){
        this.needs_update.push([row, col]);
    }
    
    redraw(){
        let r,c;
        for ([r, c] of this.needs_update){
            if (r<0 || r>=this.data.rows ||
                c<0 || c>=this.data.cols) continue;
            let tile_i = this.data.tiles[r][c];
            this.ctx.drawImage(this.tileset,
                0, tile_i*32, 32, 32,
                c*32, r*32, 32, 32);
        }
    }
    
    player_start(){
        return this.data.start;
    }
    
    solid_status(row, col){
        //console.dir(this.data);
        if (row<0 || row>=this.data.rows ||
            col<0 || col>=this.data.cols) return 1;
        return this.data.solid[row][col];
    }
    
}