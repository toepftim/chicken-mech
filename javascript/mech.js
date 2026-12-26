class MechController{
    static side_pad = 8;
    static top_pad = 5;
    static speed = 4;
    static jumping_power = 13;
    
    constructor(canvas, sprites, wireman){
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.sprites = new Image();
        this.sprites.src = sprites;
        this.sprite_i = 0;
        this.heading = 1;
        this.x = 0;
        this.y = 0;
        this.vx = 2;
        this.vy = 0;
        this.level=null;
        this.grounded=false;
        this.walled=false;
        this.t = 0;
        this.pressed_before=false;
        this.input_mappings={
            release:[],
            push:[],
            hold:[],
            free:[]
        }
        this.animations={
            idle:{
                tpf: 10,
                nframes: 2,
                frames: [0,1]
            },
            walk:{
                tpf: 2,
                nframes: 8,
                frames: [2,3,4,5,6,7,8,9]
            },
            broken:{
                tpf: 2,
                nframes: 3,
                frames: [10,11,12]
            },
            jump_up:{
                tpf:2,
                nframes:1,
                frames: [13]
            },
            jump_down:{
                tpf:2,
                nframes:1,
                frames: [14]
            }
        }
        this.wireman = wireman;
        this.won = false;
        this.lost = false;
    }
    

    set_controls(trigger_commands){
        this.input_mappings = trigger_commands;
    }

    draw(anim_tick){
        this.choose_sprite(anim_tick);
        this.ctx.drawImage(this.sprites,
            16-16*this.heading, this.sprite_i * 32,32,32,
            this.x, this.y, 32, 32);
        this.shedule_background_redraws();
    }
    
    set_level(level){
        this.level = level;
        this.reset();
        //this.draw();
    }

    reset(){
        let r,c;
        [r,c] = this.level.get_start_pos();
        this.x = c*32;
        this.y = r*32;
        this.vx = 0;
        this.vy = 0;
        this.heading = 1;
        this.pressed_before = false;
        this.won = false;
        this.lost = false;
    }
    
    shedule_background_redraws(){
        let c = Math.floor((this.x)/32);
        let r = Math.floor((this.y)/32);
        this.level.schedule_redraw(r,c);
        this.level.schedule_redraw(r,c+1);
        this.level.schedule_redraw(r+1,c);
        this.level.schedule_redraw(r+1,c+1);
    }
    
    jump(){
        if (this.grounded){
            this.vy=-MechController.jumping_power;
            this.grounded=false;
        }
    }
    
    handle_step(label){
        switch (label){
            case "turn":
                this.heading = -this.heading;
                break;
            case "walk":
                this.vx = MechController.speed;
                break;
            case "jump":
                this.jump();
                break;
            default:
                console.log("unknown step label ", label);
        }
    }
    
    handle_input_event(event){
        this.wireman.activate_control_light(event);
        if (! this.input_mappings[event]){
            console.log("unknown input event", event);
        }else{
            let step;
            for (step of this.input_mappings[event]){
                this.handle_step(step)
            }
        }
    }
    
    handle_input(){
        this.vx = 0;
        if (this.won || this.lost) return;
        let pressed = this.level.isPressed();
        if (pressed){
            if (!this.pressed_before){
                this.handle_input_event("push");
            }
            this.handle_input_event("hold");
        }
        else if (!pressed){
            if (this.pressed_before){
                this.handle_input_event("release");
            }
            this.handle_input_event("free");
        }
        this.pressed_before = pressed;
    }
    
    tick(){
        this.handle_input();
        this.move();
        ++ this.t;
    }
    
    choose_sprite(anim_tick){
        let anim;
        
        if (this.lost){
            anim = this.animations.broken;
        }else if (!this.grounded){
            if (this.vy < 0){
                anim = this.animations.jump_up;
            }else{
                anim = this.animations.jump_down;
            }
        }else if (this.vx > 0){
            anim = this.animations.walk;
        }else{
            anim = this.animations.idle;
        }
        let anim_frame = Math.trunc(anim_tick/anim.tpf)%anim.nframes;
        this.sprite_i = anim.frames[anim_frame];
    }
    
    move(){
        this.grounded = false;
        this.walled = false;
        this.vy++;
        let y = this.y + this.vy;
        let c1, c2, r1, r2;

        c1 = Math.floor((this.x+MechController.side_pad+1)/32);
        c2 = Math.floor((this.x+31-MechController.side_pad-1)/32);
        r1 = Math.floor((y+MechController.top_pad)/32);
        r2 = Math.floor((y+31)/32);

        if (this.vy > 0){
            let s1 = this.level.solid_status(r2, c1);
            let s2 = this.level.solid_status(r2, c2);
            if (s1==1 || s2==1){
                this.grounded=true;
                this.vy = 0;
                y = (r2-1)*32;
                r1 = r2 = r2-1;
            }
        }else if (this.vy < 0){
            let s1 = this.level.solid_status(r1, c1);
            let s2 = this.level.solid_status(r1, c2);
            if (s1==1 || s2==1){
                this.vy = 0;
                y = (r1+1)*32 -MechController.top_pad;
                r1 = r2 = r1+1;
            }
        }
        
        let x = this.x + this.heading*this.vx;
        {
            if (this.vx > 0){
                let c = Math.floor((x+16+this.heading*(16-MechController.side_pad))/32);
                let s1 = this.level.solid_status(r1, c);
                let s2 = this.level.solid_status(r2, c);
                if (s1==1 || s2==1){
                    x = (c-this.heading)*32+this.heading*MechController.side_pad;
                    this.walled = true
                    c1 = c2 = c-this.heading;
                }
            }
        }
        if (!this.walled){
            c1 = Math.floor((x+MechController.side_pad+1)/32);
            c2 = Math.floor((x+32-MechController.side_pad-1)/32);
        }
        this.y = y;
        this.x = x;

        let lose = false, win = false;
        let r, c;
        for ([r, c] of [[r1, c1], [r1, c2], [r2, c1], [r2, c2]]){
            let s = this.level.solid_status(r, c);
            lose = lose || s == 2;
            win = win || s == 3;
        }
        if (lose) {
            this.lost = true;
            this.level.lose();
        } 
        else if (win) this.level.win();
    }

    win(){
        this.won = true;
    }
    
}
