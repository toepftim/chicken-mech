const trigger_colors = {

};

let plug_systems = [];

class Plug{
    constructor(context, position, label, trigger=false){
        this.ctx = context;
        this.pos = position;
        this.label = label;
        this.trigger = trigger;
        this.system = plug_systems.length;
        plug_systems.push({plugs:[this], trigger:trigger?label:null});
    }

    draw(){
        this.ctx.beginPath();
        this.ctx.arc(this.pos.x, this.pos.y, 10, 0, 2*Math.PI);
        this.ctx.fillStyle = "black";
        this.ctx.fill()
        this.ctx.textAlign="center"
        this.ctx.fillText(this.label, this.pos.x, this.pos.y+20);
    }

    can_connect(other){
        if (this.system == other.system){
            console.log("can't connect system to itself.")
            return false;
        } 
        if (plug_systems[this.system].trigger !== null && plug_systems[other.system].trigger !== null){
            console.log("can't connect two trigering systems.")
            console.dir(plug_systems);
            return false;
        }
        return true;
    }

    try_connect(other){
        if (this.can_connect(other)){
            let sys1, sys2, p;
            [sys1, sys2] = this.system < other.system ? [this.system, other.system] : [other.system, this.system];
            for (p of plug_systems[sys2].plugs){
                p.system = sys1
                plug_systems[sys1].plugs.push(p);
            }
            return true;
        }
        return false;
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
        this.ctx.beginPath();
        this.ctx.moveTo(this.start_plug.pos.x, this.start_plug.pos.y);
        this.ctx.lineTo(this.end_pos.x, this.end_pos.y);
        this.ctx.strokeStyle = "blue";
        this.ctx.stroke();
    }
}

class WiringManager{
    constructor(canvas){
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.offset = 50;
        this.triggers;
        this.commands;
        this.plugs = [];
        this.wires = [];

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
        this.triggers = data.triggers;
        this.commands = data.commands;
        plug_systems = [];
        this.plugs = [];
        const tilesize = 64
        const cols = 4;
        const rows = Math.ceil(this.commands.length/cols)+1;
        this.canvas.width = this.offset + cols*tilesize;
        this.canvas.height = rows*tilesize;
        for (let i = 0; i<this.triggers.length; ++i){
            this.plugs.push(new Plug(this.ctx, {x:this.offset+(i+.5)*tilesize, y:tilesize/2}, this.triggers[i], true));
        }
        for (let i=0; i<this.commands.length; ++i){
            this.plugs.push(new Plug(this.ctx, {x:this.offset+(i%cols + .5)*tilesize, y:tilesize*(Math.floor(i/cols)+1.5)}, this.commands[i]));
        }
        this.wires = [];
    }

    draw(){
        this.ctx.fillStyle = "white";
        this.ctx.fillRect(0,0,this.canvas.width, this.canvas.height);
        for (let p of this.plugs){
            p.draw();
        }
        for(let w of this.wires){
            w.draw();
        }
        if(this.active_wire){
            this.active_wire.draw();
        }
    }

    get_trigger_commands(){
        let result = {};
        for (let t of this.triggers){
            result[t] = [];
        }

        for (let p of this.plugs){
            if (!p.trigger){
                let sys = plug_systems[p.system]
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
        let rect = this.canvas.getBoundingClientRect();
        let scale = this.canvas.width / rect.width;
        return{
            x: scale*(x-rect.left),
            y: scale*(y-rect.top)
        }
    }

    handle_ptrmove(x, y){
        if (this.active_wire){
            let ptr_pos = this.viewport_to_canvas(x, y);
            this.active_wire.move_to(ptr_pos);
        }
    }

    handle_ptrdown(x, y){
        let ptr_pos = this.viewport_to_canvas(x, y);
        for (let p of this.plugs){
            let dist_sq = (ptr_pos.x-p.pos.x)**2 + (ptr_pos.y - p.pos.y)**2;
            if (dist_sq <= 15**2){
                this.active_wire = new Wire(this.ctx, p);
                break;
            }
        }
    }

    handle_ptrup(x, y){
        if (this.active_wire){
            let ptr_pos = this.viewport_to_canvas(x, y);
            for (let p of this.plugs){
                let dist_sq = (ptr_pos.x-p.pos.x)**2 + (ptr_pos.y - p.pos.y)**2;
                if (dist_sq <= 15**2){
                    let connected = this.active_wire.try_connect(p);
                    if (connected) this.wires.push(this.active_wire);
                    break;
                }
            }
            this.active_wire = null;
        }
    }
}