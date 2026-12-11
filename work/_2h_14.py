def R(s,old,new):
    assert s.count(old)==1,(s.count(old),old[:80])
    return s.replace(old,new)
def apply(s):
    # camera-near fade: particles closer than 0.8 m vanish, full alpha from 3.5 m (inside a Viper pit / next to a Toxic Screen the 1.6-3.2 m wisps filled the screen with pale blobs)
    s=R(s,'void main(){ vC = aCol; vec4 mv = modelViewMatrix * vec4(position, 1.0);','void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vC = vec4(aCol.rgb, aCol.a * smoothstep(0.8, 3.5, -mv.z));')
    # pit / cloud wisps a touch fainter (cloud .6 -> .45, pit .6 -> .2: inside the pit the pale blobs hid the whole view)
    s=R(s,'k === "cloud" ? 0.9 : 0.5, 0.6, 0, 0.6); } /* 2H','k === "cloud" ? 0.9 : 0.5, k === "cloud" ? 0.45 : 0.2, 0, 0.6); } /* 2H')
    return s
