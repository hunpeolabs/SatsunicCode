import java.util.*;
public class Solution {
    @SuppressWarnings("unchecked") static Map<String,Object> obj(Object x) { return (Map<String,Object>)x; }
    @SuppressWarnings("unchecked") static List<Object> list(Object x) { return (List<Object>)x; }
    static long num(Object x) { return ((Number)x).longValue(); }
    static String str(Object x) { return (String)x; }
    static long[] arr(Object x) { List<Object> a=list(x); long[] r=new long[a.size()]; for(int i=0;i<r.length;i++)r[i]=num(a.get(i)); return r; }
    static List<Object> boxed(long[] a) { List<Object> r=new ArrayList<>(); for(long x:a)r.add(x);return r; }
    public static Object solve(Object data) {
        Map<String,Object> d=obj(data);
int cap=(int)num(d.get("capacity")),front=0,count=0;long[]a=new long[cap];List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);switch(str(o.get("op"))){case "enQueue":if(count==cap)out.add(false);else{a[(front+count)%cap]=num(o.get("value"));count++;out.add(true);}break;case "deQueue":if(count==0)out.add(false);else{front=(front+1)%cap;count--;out.add(true);}break;case "Front":out.add(count==0?-1:a[front]);break;case "Rear":out.add(count==0?-1:a[(front+count-1)%cap]);break;case "isEmpty":out.add(count==0);break;default:out.add(count==cap);}}return out;
    }
}
