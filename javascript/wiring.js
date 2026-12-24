const sprite_info = {
    "push":{
        sprite_i: 0,
        color: "green"
    },
    "release":{
        sprite_i: 1,
        color: "red"
    },
    "hold":{
        sprite_i: 2,
        color: "chartreuse",
    },
    "free":{
        sprite_i: 3,
        color: "DeepPink",
    },
    null:{
        sprite_i: 4,
        color: "gray",
    }
};

const trigger_options = ["push", "hold", "release", "free"];

const command_sprites = {
    walk:0,
    jump:1,
    turn:2
}

const handling_radius = 5

class OrientationKeeper{
    static portrait_query;
    static portrait_mode;
    static canvas_height;

    static {
        this.portrait_query = window.matchMedia("(orientation: portrait)");
        console.log("portrait? ", this.portrait_query.matches);
        this.portrait_mode = this.portrait_query.matches;
        this.portrait_query.addEventListener("change", ()=>{
            console.log("detected orientation change. Portrait: ", this.portrait_query.matches);
            this.portrait_mode = this.portrait_query.matches
        });
    }

    static display_coords(pos){
        if (this.portrait_mode) return [pos.x, pos.y];
        else return [this.canvas_height-pos.y, pos.x];
    }

    static board_coords(x, y){
        if (this.portrait_mode) return [x, y];
        else return [y, this.canvas_height-x];
    }

}

class ConnectionTree{
    static allNodes = [];

    static clearStructure(){
        ConnectionTree.allNodes = [];
    }

    constructor(trigger, plug){
        this.id = ConnectionTree.allNodes.length;
        this.plug = plug;
        ConnectionTree.allNodes.push(this);
        this.trigger = trigger;
        this._root = this;
        this.parent = null;
        this.children = [];
    }

    get root(){
        if (this._root != this && this._root._root != this._root){
            this._root = this._root.root;
        }
        return this._root;
    }

    get color(){
        return sprite_info[this.root.trigger].color;
    }

    has_connection(){
        return this._root != this || this.children.length > 0;
    }

    can_connect(other){
        if (!other instanceof ConnectionTree){
            return false;
        }
        if (this.root.id == other.root.id){
            //console.log("trying to connect system to itself!");
            return false;
        }
        if (this.root.trigger!=null && other.root.trigger!=null){
            //console.log("trying to connect two trigger systems!", this.root.trigger, other.root.trigger);   
            return false;
        };
        return true;
    }

    try_make_parent_of(other){
        if (other.parent === this){
            return true;
        } 
        if (other.parent != null){
            if (!other.try_make_parent_of(other.parent)) return false;
            other.propagate_root(this);
        }
        other.parent = this;
        other._root = this.root;
        this.children.push(other);
        if (this.parent == other){
            other.children.splice(other.children.indexOf(this), 1);
            this.parent = null;
        }
        return true;
    }

    try_connect(other){
        if (!this.can_connect(other)) return false;
        let success;
        if (this.root.trigger){
            success = this.try_make_parent_of(other);
        }else{
            success = other.try_make_parent_of(this);
        }
        return success;
    }

    try_disconnect(other){
        if (this.children.includes(other)){
            this.children.splice(this.children.indexOf(other), 1);
            other.parent = null;
            other.propagate_root(other);
            return true;
        }else if (other.children.includes(this)){
            other.children.splice(other.children.indexOf(this), 1);
            this.parent = null;
            this.propagate_root(this);
            return true;
        }
        return false;
    }

    propagate_root(root){
        this._root = root;
        for (let c of this.children){
            c.propagate_root(root);
        }
    }

    get_plugs (){
        let plugs = [this.plug];
        for (let cn of this.children){
            plugs = plugs + cn.get_plugs();
        }
        return plugs;
    }

    get_child_plugs(){
        let plugs = [];
        for (let cn of this.children){
            plugs = plugs + cn.get_plugs();
        }
        return plugs;
    }
}

class Plug{
    constructor(context, position, label, sprites){
        this.sprites = sprites;
        this.ctx = context;
        this.pos = position;
        this.label = label;
    }

    draw(sprite_i){
        let x, y;
        [x,y] = OrientationKeeper.display_coords(this.pos);
        if (this.system.has_connection()){
            this.ctx.fillStyle = this.system.color;
        }
        else{
            this.ctx.fillStyle = "black";
        }
        this.ctx.fillRect(x-4, y-4, 8, 8);

        this.ctx.drawImage(this.sprites,
            0, sprite_i*32, 32,32,
            x-16, y-16, 32, 32);
    }

    try_connect(other){
        return this.system.try_connect(other.system);
    }
    try_disconnect(other){
        return this.system.try_disconnect(other.system);
    }
}

class TriggerPlug extends Plug{
    constructor(context, position, label, sprites){
        super(context, position, label, sprites);
        this.trigger = true;
        this.active = 0;
        this.system = new ConnectionTree(label, this);
        this.color = sprite_info[label].color;
    }

    draw(){
        let x, y;
        [x,y] = OrientationKeeper.display_coords(this.pos);
        this.ctx.fillStyle = this.color;
        this.ctx.fillRect(x-5, y-15, 10, 10);
        if (this.active <= 0){
            this.ctx.fillStyle = "black";
            this.ctx.globalAlpha = .5;
            this.ctx.fillRect(x-5, y-15, 10, 10);
            this.ctx.globalAlpha = 1;
        }else{
            --this.active;
            let gradient = this.ctx.createRadialGradient(x, y-9, 0, x, y-9, 5);
            gradient.addColorStop(0, 'white');
            gradient.addColorStop(1, this.color);
            this.ctx.fillStyle = gradient;
            this.ctx.fillRect(x-5, y-15, 10, 10);
        }
        let sprite_i = sprite_info[this.label].sprite_i;
        super.draw(sprite_i);
    }

    activate(){
        this.active = this.active == 0 ? 10 : this.active < 2 ? 2 : this.active;
    }
}

class CommandPlug extends Plug{

    constructor(context, position, label, sprites){
        super(context, position, label, sprites)
        this.trigger = false;
        this.system = new ConnectionTree(null, this);
    }

    draw(){
        let x, y;
        [x,y] = OrientationKeeper.display_coords(this.pos);
        let sprite_i = sprite_info[this.trigger ? this.label : null].sprite_i;
        super.draw(sprite_i);
        sprite_i = command_sprites[this.label];
        this.ctx.drawImage(this.sprites,
            8*(sprite_i%4), 7*32 + Math.trunc(sprite_i/4), 8, 8,
            x-4, y+6, 8, 8
        )
    }
}

class DummyPlug {
    constructor(context, position, sprites, trigger){
        this.sprites = sprites;
        this.ctx = context;
        this.pos = position;
        this.sprite_i = trigger ? 5 : 6;
    }

    draw(){
        let x, y;
        [x,y] = OrientationKeeper.display_coords(this.pos);
        this.ctx.drawImage(this.sprites,
            0, this.sprite_i*32, 32,32,
            x-16, y-16, 32, 32);
    }
}

class Wire{
    constructor(context, start_plug){
        this.ctx = context;
        this.start_plug = start_plug;
        this.end_pos = start_plug.pos;
    }

    move_to(end_pos){
        this.end_pos = end_pos
    }

    try_connect(end_plug){
        let success = this.start_plug.try_connect(end_plug);
        if (success){
            this.end_plug = end_plug;
            this.end_pos = end_plug.pos;
        }
        return success;
    }

    draw(){
        let x0, y0, x1, y1;
        [x0,y0] = OrientationKeeper.display_coords(this.start_plug.pos);
        [x1,y1] = OrientationKeeper.display_coords(this.end_pos);
        this.ctx.beginPath();
        this.ctx.moveTo(x0, y0);
        this.ctx.lineTo(x1, y1);
        this.ctx.strokeStyle = this.start_plug.system.color;
        this.ctx.lineWidth = 2;
        this.ctx.stroke();
    }

    try_grab(ptr_pos){
        let dist;
        let vx = this.end_plug.pos.x - this.start_plug.pos.x;
        let vy = this.end_plug.pos.y - this.start_plug.pos.y;
        let ux1 = ptr_pos.x - this.start_plug.pos.x;
        let uy1 = ptr_pos.y - this.start_plug.pos.y;
        let len = Math.sqrt(vx**2+vy**2);

        let par_dist = (vx*uy1 - vy*ux1)/len;
        if (Math.abs(par_dist) > handling_radius) return false;
        let ux2 = ptr_pos.x - this.end_plug.pos.x;
        let uy2 = ptr_pos.y - this.end_plug.pos.y;
        let dist_from_start = Math.sqrt(ux1**2+uy1**2);
        let dist_from_end = Math.sqrt(ux2**2+uy2**2);
        if (ux1*vx + uy1*vy <=0){
            dist = dist_from_start;
        }else{
            if (ux2*vx + uy2*vy >=0){
                dist = dist_from_end;
            }else{
                dist = par_dist;
            }
        }
        if (dist > handling_radius) return false;
        if (this.start_plug.try_disconnect(this.end_plug)){
            if (dist_from_end > dist_from_start){
                this.start_plug = this.end_plug;
            }
            this.end_plug = null;
            this.end_pos = OrientationKeeper.display_coords(ptr_pos);
            return true;
        }
    }
}

class WiringManager{
    static tilesize = 34;
    static cols = 4;
    static rows = 5;


    constructor(canvas, driver){
        this.sprites = new Image();
        this.sprites.src = "img/wiring-tiles.png";
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.triggers;
        this.commands;
        this.trigger_plugs = {};
        this.plugs = [];
        this.fake_plugs = [];
        this.wires = [];
        this.driver = driver;

        this.canvas.addEventListener("pointermove", (e)=>{
            this.handle_ptrmove(e.x, e.y);
            e.preventDefault();
        });
        this.canvas.addEventListener("pointerdrag", (e)=>{
            this.handle_ptrmove(e.x, e.y);
            e.preventDefault();
        });
        this.canvas.addEventListener("pointerdown", (e)=>{
            this.handle_ptrdown(e.x, e.y);
            e.preventDefault();
        });
        this.canvas.addEventListener("pointerup", (e)=>{
            this.handle_ptrup(e.x, e.y);
            e.preventDefault();
        });

        this.running = null;

        this.setCanvasShape();
        OrientationKeeper.portrait_query.addEventListener("change", ()=>{this.setCanvasShape()});
        OrientationKeeper.canvas_height = WiringManager.rows*WiringManager.tilesize;
    }

    setCanvasShape(){
        if (OrientationKeeper.portrait_query.matches){
            this.canvas.width = WiringManager.cols*WiringManager.tilesize;
            this.canvas.height = WiringManager.rows*WiringManager.tilesize;
        }else{
            this.canvas.width = WiringManager.rows*WiringManager.tilesize;
            this.canvas.height = WiringManager.cols*WiringManager.tilesize;
        }
    }


    start(){
        if (!this.running){
            this.running = window.setInterval(()=>{ this.draw();}, 30);
        }
    }

    stop(){
        if (this.running){
            window.clearInterval(this.running);
            this.running = null;
        }
    }

    set_triggers_and_commands(data){
        ConnectionTree.clearStructure();
        this.triggers = data.triggers;
        this.commands = data.commands;
        this.plugs = [];
        this.trigger_plugs = {};
        const cols = WiringManager.cols;
        const rows = WiringManager.rows;
        for (let [i,t] of trigger_options.entries()){
            if (data.triggers.includes(t)){
                let p = new TriggerPlug(this.ctx, {x:(i+.5)*WiringManager.tilesize, y:WiringManager.tilesize/2}, t, this.sprites);
                this.trigger_plugs[t] = p;
                this.plugs.push(p);
            }else{
                this.trigger_plugs[t] = null;
                this.fake_plugs.push(new DummyPlug(this.ctx, {x:(i+.5)*WiringManager.tilesize, y:WiringManager.tilesize/2}, this.sprites, true));
            }
        }
        let i;
        for (i=0; i<this.commands.length; ++i){
            this.plugs.push(new CommandPlug(this.ctx, {x:(i%cols + .5)*WiringManager.tilesize, y:WiringManager.tilesize*(Math.floor(i/cols)+1.5)}, this.commands[i], this.sprites));
        }
        const used_rows = Math.max(Math.ceil(i/cols), 2);
        document.querySelector(":root").style.setProperty("--command-rows", used_rows);

        const full_board = cols*rows;
        for (; i<full_board; ++i){
            this.fake_plugs.push(new DummyPlug(this.ctx, {x:(i%cols + .5)*WiringManager.tilesize, y:WiringManager.tilesize*(Math.floor(i/cols)+1.5)}, this.sprites, false));  
        }
        this.wires = [];
    }

    activate_control_light(event){
        if (this.trigger_plugs[event]){
            this.trigger_plugs[event].activate();
        }
    }

    draw(){
        this.ctx.fillStyle = "#C2C2D1FF";
        this.ctx.fillRect(0,0,this.canvas.width, this.canvas.height);
        for (let p of this.plugs){
            p.draw();
        }
        for (let p of this.fake_plugs){
            p.draw();
        }
        this.driver.draw();
        for(let w of this.wires){
            w.draw();
        }
        if(this.active_wire){
            this.active_wire.draw();
        }
    }

    get_trigger_commands(){
        let result = {};
        for (let t of trigger_options){
            result[t] = [];
        }

        for (let p of this.plugs){
            if (!p.trigger){
                let sys = p.system.root;
                let t = sys.trigger;
                console.log(p.label, "is triggered by", t);
                if (t){
                    result[t].push(p.label);
                }
            }
        }
        return result;
    }

    viewport_to_canvas(x, y){
        const rect = this.canvas.getBoundingClientRect();
        const scale = this.canvas.width / rect.width;
        let cx = scale*(x-rect.left);
        let cy = scale*(y-rect.top);
        [cx,cy] = OrientationKeeper.board_coords(cx, cy);

        return{
            x: cx,
            y: cy
        }
    }


    handle_ptrmove(x, y){
        if (this.active_wire){
            let ptr_pos = this.viewport_to_canvas(x, y);
            this.active_wire.move_to(ptr_pos);
        }
    }

    handle_ptrdown(x, y){
        console.log(x, y);
        let ptr_pos = this.viewport_to_canvas(x, y);
        console.log(ptr_pos);
        for (let p of this.plugs){
            let dist_sq = (ptr_pos.x-p.pos.x)**2 + (ptr_pos.y - p.pos.y)**2;
            if (dist_sq <= handling_radius**2){
                this.active_wire = new Wire(this.ctx, p);
                break;
            }
        }
        if (!this.active_wire){
            let i, w;
            for ([i, w] of this.wires.entries()){
                if (w.try_grab(ptr_pos)){
                    this.active_wire = w;
                    this.wires.splice(i, 1)
                    break;
                }
            }
        }
    }

    handle_ptrup(x, y){
        if (this.active_wire){
            let ptr_pos = this.viewport_to_canvas(x, y);
            for (let p of this.plugs){
                let dist_sq = (ptr_pos.x-p.pos.x)**2 + (ptr_pos.y - p.pos.y)**2;
                if (dist_sq <= handling_radius**2){
                    let connected = this.active_wire.try_connect(p);
                    if (connected) this.wires.push(this.active_wire);
                    break;
                }
            }
            this.active_wire = null;
        }
    }
}