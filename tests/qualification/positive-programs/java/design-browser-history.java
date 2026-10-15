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
List<String>history=new ArrayList<>();history.add(str(d.get("homepage")));int at=0;List<Object>out=new ArrayList<>();for(Object raw:list(d.get("operations"))){Map<String,Object>o=obj(raw);String op=str(o.get("op"));if(op.equals("visit")){while(history.size()>at+1)history.remove(history.size()-1);history.add(str(o.get("url")));at++;out.add(null);}else{int steps=(int)num(o.get("steps"));at=op.equals("back")?Math.max(0,at-steps):Math.min(history.size()-1,at+steps);out.add(history.get(at));}}return out;
    }
}
