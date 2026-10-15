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
List<Object>a=list(d.get("words"));int width=(int)num(d.get("width"));List<String>out=new ArrayList<>();for(int start=0;start<a.size();){int end=start+1,letters=str(a.get(start)).length();while(end<a.size()&&letters+str(a.get(end)).length()+end-start<=width){letters+=str(a.get(end)).length();end++;}int count=end-start;StringBuilder line=new StringBuilder(str(a.get(start)));for(int i=1;i<count;i++){int spaces=end==a.size()?1:(width-letters)/(count-1)+(i<=(width-letters)%(count-1)?1:0);line.append(" ".repeat(spaces)).append(str(a.get(start+i)));}while(line.length()<width)line.append(" ");out.add(line.toString());start=end;}return out;
    }
}
